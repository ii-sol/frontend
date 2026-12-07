import React, { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, ColorType, HistogramSeries, createChart } from "lightweight-charts";
import { money } from "./paperFormat";

const UP = "#bf2945";
const DOWN = "#2462b9";
const EMPTY = [];
const volumeFormat = new Intl.NumberFormat("ko-KR");

function byTime(value) {
  if (typeof value !== "object") return value;
  return [value.year, value.month, value.day]
    .map((part, index) => String(part).padStart(index ? 2 : 4, "0"))
    .join("-");
}

function renderableCandles(candles, interval) {
  const unique = new Map();
  for (const candle of candles) {
    const time = interval === "1d"
      ? candle.tradingDate
      : Math.floor(Date.parse(candle.startsAt) / 1000);
    const open = Number(candle.open);
    const high = Number(candle.high);
    const low = Number(candle.low);
    const close = Number(candle.close);
    if (interval === "1d" && !/^\d{4}-\d{2}-\d{2}$/.test(time)) continue;
    if (interval === "1m" && !Number.isFinite(time)) continue;
    if (![open, high, low, close].every(Number.isFinite)) continue;
    if (!(open > 0 && close > 0 && low > 0 && high >= Math.max(open, close) && low <= Math.min(open, close))) continue;
    const amount = candle.volume == null ? null : Number(candle.volume);
    unique.set(time, {
      time, open, high, low, close,
      volume: amount !== null && Number.isFinite(amount) && amount >= 0 ? amount : null,
    });
  }
  return [...unique.values()].sort((left, right) => left.time < right.time ? -1 : left.time > right.time ? 1 : 0);
}

export default function PaperChart({ candles = EMPTY, currency, interval }) {
  const host = useRef(null);
  const surface = useRef(null);
  const lookup = useRef(new Map());
  const [selected, setSelected] = useState(null);
  const [failed, setFailed] = useState(false);
  const bars = useMemo(() => renderableCandles(candles, interval), [candles, interval]);
  const exchangeTime = useMemo(() => new Intl.DateTimeFormat("ko-KR", {
    timeZone: currency === "USD" ? "America/New_York" : "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }), [currency]);
  const timeLabel = (time) => typeof time === "number"
    ? exchangeTime.format(new Date(time * 1000))
    : byTime(time);

  useEffect(() => {
    if (!host.current) return;
    const formatTime = (time) => typeof time === "number"
      ? exchangeTime.format(new Date(time * 1000))
      : byTime(time);
    let chart;
    try {
      chart = createChart(host.current, {
        autoSize: true,
        height: host.current.clientHeight || 300,
        layout: {
          background: { type: ColorType.Solid, color: "#ffffff" },
          textColor: "#425878",
          attributionLogo: true,
          fontFamily: "Pretendard Variable, system-ui, sans-serif",
        },
        grid: { horzLines: { color: "#eaf0f8" }, vertLines: { color: "#eef3fa" } },
        handleScroll: { vertTouchDrag: false },
        rightPriceScale: { borderColor: "#dce6f3" },
        localization: { timeFormatter: formatTime },
        timeScale: {
          timeVisible: interval === "1m",
          secondsVisible: false,
          borderColor: "#dce6f3",
          tickMarkFormatter: interval === "1m" ? formatTime : undefined,
        },
      });
      const price = chart.addSeries(CandlestickSeries, {
        upColor: UP, wickUpColor: UP, downColor: DOWN, wickDownColor: DOWN, borderVisible: false,
        priceFormat: { type: "custom", minMove: currency === "USD" ? 0.0001 : 1, formatter: (value) => money(value, currency) },
      });
      const volume = chart.addSeries(HistogramSeries, {
        priceFormat: { type: "volume" }, priceLineVisible: false, lastValueVisible: false,
      }, 1);
      chart.panes()[1]?.setHeight(68);
      chart.subscribeCrosshairMove(({ time }) => setSelected(time == null ? null : lookup.current.get(byTime(time)) ?? null));
      surface.current = { chart, price, volume, hasData: false };
    } catch {
      chart?.remove();
      setFailed(true);
      return;
    }
    return () => {
      surface.current = null;
      chart.remove();
    };
  }, [currency, exchangeTime, interval]);

  useEffect(() => {
    const view = surface.current;
    if (!view) return;
    const range = view.hasData ? view.chart.timeScale().getVisibleRange() : null;
    lookup.current = new Map(bars.map((bar) => [bar.time, bar]));
    view.price.setData(bars.map(({ volume, ...bar }) => bar));
    view.volume.setData(bars.filter((bar) => bar.volume !== null).map((bar) => ({
      time: bar.time, value: bar.volume, color: bar.close >= bar.open ? "#f4c1cc" : "#b9d4fa",
    })));
    if (range && bars.length) view.chart.timeScale().setVisibleRange(range);
    else if (bars.length) view.chart.timeScale().fitContent();
    view.hasData = bars.length > 0;
  }, [bars, currency, interval]);

  const active = (selected && lookup.current.get(selected.time)) || bars.at(-1);
  return (
    <figure className="paper-chart">
      {active && (
        <figcaption className="paper-chart-values">
          <span>{timeLabel(active.time)}</span>
          <span>시가 <strong>{money(active.open, currency)}</strong></span>
          <span>고가 <strong>{money(active.high, currency)}</strong></span>
          <span>저가 <strong>{money(active.low, currency)}</strong></span>
          <span>종가 <strong>{money(active.close, currency)}</strong></span>
          <span>거래량 <strong>{active.volume === null ? "—" : volumeFormat.format(active.volume)}</strong></span>
        </figcaption>
      )}
      <div className="paper-chart-canvas" ref={host} role="img" aria-label="시가·고가·저가·종가 캔들과 거래량 차트" hidden={failed} />
      {(failed || !bars.length) && <p className="paper-notice">{failed ? "이 브라우저에서 차트를 표시하지 못했어요." : "표시할 봉 데이터가 없어요."}</p>}
      {!failed && bars.length > 0 && <button type="button" className="paper-quiet" onClick={() => surface.current?.chart.timeScale().scrollToRealTime()}>최근 봉 보기</button>}
    </figure>
  );
}
