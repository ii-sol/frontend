import { baseInstance } from "./api";
import { setCookie } from "./cookie";

export const join = async (userData, signal) => {
  const { data, status } = await baseInstance.post("/auth/join", userData, { signal });
  if (data?.success !== true) throw new Error("Incomplete registration response");
  return { accountPending: status === 202 };
};

export const login = async (phoneNum, accountInfo, signal) => {
  try {
    const response = await baseInstance.post("/auth/login", {
      phoneNum,
      accountInfo,
    }, { signal });
    const accessToken = response.headers.authorization;
    const refreshToken = response.headers.get("refresh-token");
    const userInfo = response.data.response;
    if (response.data.success !== true || !accessToken || !refreshToken || !userInfo) {
      throw new Error("Incomplete sign-in response");
    }
    setCookie("accessToken", accessToken, { path: "/" });
    setCookie("refreshToken", refreshToken, { path: "/" });
    return { userInfo, accessToken, refreshToken };
  } catch (error) {
    throw error;
  }
};

export const checkPhoneNum = async (phoneNum, signal) => {
  const { data } = await baseInstance.post("/auth/useful-phone", { phoneNum }, { signal });
  return data?.success === true && data.response === true;
};

export const fetchUserInfo = async (sn) => {
  try {
    const response = await baseInstance.get(`/users/${sn}`);

    return response.data.response;
  } catch (error) {
    throw error;
  }
};

export const updateUserInfo = async (newData) => {
  try {
    const response = await baseInstance.put(`/users`, newData);
    return response.data.response;
  } catch (error) {
    throw error;
  }
};

export const fetchContacts = async (signal) => {
  const { data } = await baseInstance.get("/users/contacts", { signal });
  if (data?.success !== true || !Array.isArray(data.response)) throw new Error("Invalid guardian contacts");
  return data.response;
};

export const deleteParent = async (sn) => {
  try {
    const response = await baseInstance.delete(`/users/${sn}`);
    return response.data.response;
  } catch (error) {
    throw error;
  }
};

export const addMember = async (requestData) => {
  try {
    const { data } = await baseInstance.post("/users", requestData);
    if (data?.success !== true || !data.response) throw new Error("Guardian connection was not confirmed");
    return data.response;
  } catch (error) {
    throw error.response?.data?.error ?? error;
  }
};

export const fetchFamilyInfo = async (signal) => {
  const baseUrl = `/users/my-family`;
  try {
    const response = await baseInstance.get(baseUrl, { signal });

    return response.data;
  } catch (error) {
    throw error;
  }
};
