import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }

    let message = "Something went wrong. Please try again.";

    if (error.code === "ECONNABORTED") {
      message = "The server took too long to respond.";
    } else if (!error.response) {
      message = `Cannot reach the API at ${API_BASE_URL}. Is the FastAPI server running?`;
    } else if (error.response.status === 422) {
      message = "Some input values are invalid. Please check the form.";
    } else if (error.response.data?.detail) {
      message =
        typeof error.response.data.detail === "string"
          ? error.response.data.detail
          : "The server rejected the request.";
    } else if (error.response.status >= 500) {
      message = "The server hit an error while processing the request.";
    }

    const wrapped = new Error(message);
    wrapped.status = error.response?.status;
    wrapped.original = error;
    return Promise.reject(wrapped);
  },
);

export default client;
