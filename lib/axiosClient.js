import axios from 'axios';

const axiosClient = axios.create({
  withCredentials: true,
});

let onUnauthorized = null;

export function setOnUnauthorized(handler) {
  onUnauthorized = handler;
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config && error.config.url;
    const isSessionCheck = url && url.includes('/admin/current-user');
    if (
      error.response
      && error.response.status === 401
      && onUnauthorized
      && !isSessionCheck
    ) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export default axiosClient;
