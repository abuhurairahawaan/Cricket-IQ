export const isAuthenticated = () => {
  return localStorage.getItem("auth") === "true";
};

export const loginUser = (user) => {
  localStorage.setItem("auth", "true");
  localStorage.setItem("user", JSON.stringify(user));
};

export const logoutUser = () => {
  localStorage.removeItem("auth");
  localStorage.removeItem("user");
};

export const registerUser = (user) => {
  localStorage.setItem("registeredUser", JSON.stringify(user));
};
