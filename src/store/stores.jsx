import { combineReducers, configureStore } from "@reduxjs/toolkit";
import storage from "redux-persist/lib/storage";
import { getCookie } from "../services/cookie";
import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  createTransform,
  persistReducer,
  persistStore,
} from "redux-persist";
import loanReducer from "./reducers/Loan/loan";
import historyReducer from "./reducers/common/history";
import investReducer from "./reducers/Invest/invest";
import portfolioReducer from "./reducers/Invest/portfolio";
import missionReducer from "./reducers/Mission/mission";
import notiReducer from "./reducers/Noti/notification";
import userReducer from "./reducers/Auth/user";
import profileReducer from "./reducers/common/profile";
import allowanceReducer from "./reducers/Allowance/allowance";
import accountReducer from "./reducers/Account/account";
import suggestDetailReducer from "./reducers/Invest/suggestDetail";

const userSession = createTransform(
  ({ accessToken, refreshToken, ...profile }) => profile,
  (profile) => ({
    ...profile,
    accessToken: getCookie("accessToken"),
    refreshToken: getCookie("refreshToken"),
  }),
  { whitelist: ["user"] },
);

const rootPersistConfig = {
  key: "isol-child",
  transforms: [userSession],
  storage: storage,
  whitelist: ["invest", "user", "profile", "portfolio", "account"],
};

const rootReducer = combineReducers({
  history: historyReducer,
  invest: investReducer,
  portfolio: portfolioReducer,
  mission: missionReducer,
  loan: loanReducer,
  noti: notiReducer,
  user: userReducer,
  account: accountReducer,
  profile: profileReducer,
  allowance: allowanceReducer,
  suggestDetail: suggestDetailReducer,
});

const persistedReducer = persistReducer(rootPersistConfig, rootReducer);

const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoreActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

const persistor = persistStore(store);

export { store, persistor };
