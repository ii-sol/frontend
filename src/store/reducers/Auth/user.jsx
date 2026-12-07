import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { removeCookie } from "../../../services/cookie";
import { fetchFamilyInfo as reqFetchFamilyInfo } from "../../../services/user";

const initialState = {
  isLoggedIn: false,
  userInfo: { sn: "null", familyInfo: [] },
  accessToken: null,
  refreshToken: null,
};

export const fetchFamilyInfo = createAsyncThunk(
  "user/fetchFamilyInfo",
  async (_, { signal }) => {
    const data = await reqFetchFamilyInfo(signal);
    if (data?.success !== true || !Array.isArray(data.response)) throw new Error("Invalid guardian list");
    return data.response;
  }
);

const userSlice = createSlice({
  name: "user",
  initialState: initialState,
  reducers: {
    loginSuccess(state, action) {
      state.isLoggedIn = true;
      state.userInfo = action.payload.userInfo;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
    },
    logout(state) {
      state.isLoggedIn = false;
      state.userInfo = null;
      state.accessToken = null;
      state.refreshToken = null;
      removeCookie("accessToken");
      removeCookie("refreshToken");
    },
    setFamilyInfo(state, action) {
      state.userInfo.familyInfo = [
        ...state.userInfo.familyInfo,
        action.payload,
      ];
    },
    removeFamilyMember(state, action) {
      if (state.userInfo?.sn === action.payload.owner) {
        state.userInfo.familyInfo = (state.userInfo.familyInfo ?? [])
          .filter((member) => member.sn !== action.payload.member);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFamilyInfo.fulfilled, (state, action) => {
        if (state.familyRequestId !== action.meta.requestId || state.userInfo?.sn !== action.meta.arg) return;
        state.loading = "fulfilled";
        state.userInfo.familyInfo = action.payload;
      })
      .addCase(fetchFamilyInfo.pending, (state, action) => {
        state.familyRequestId = action.meta.requestId;
        state.loading = "pending";
      })
      .addCase(fetchFamilyInfo.rejected, (state, action) => {
        if (state.familyRequestId === action.meta.requestId && !action.meta.aborted) state.loading = "rejected";
      });
  },
});

export const { loginSuccess, logout, setFamilyInfo, removeFamilyMember } = userSlice.actions;

export default userSlice.reducer;
