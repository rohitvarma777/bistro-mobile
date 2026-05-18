import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

class APIClient {
  public client: AxiosInstance;

  constructor(baseURL: string) {
    this.client = axios.create({ baseURL, timeout: 15000 });

    this.client.interceptors.request.use((config) => {
      const { accessToken } = useAuthStore.getState();
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
      return config;
    });

    // Auto-refresh on 401
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as RetryableRequest;
        if (
          error.response?.status === 401 &&
          originalRequest &&
          !originalRequest._retry &&
          !originalRequest.url?.includes('/auth/')
        ) {
          originalRequest._retry = true;
          try {
            await useAuthStore.getState().refreshTokens();
            const { accessToken } = useAuthStore.getState();
            if (accessToken) {
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            }
            return this.client(originalRequest);
          } catch {
            useAuthStore.getState().logout();
          }
        }
        return Promise.reject(error);
      }
    );
  }

  async get(url: string, config = {}) { return this.client.get(url, config); }
  async post(url: string, data = {}, config = {}) { return this.client.post(url, data, config); }
  async put(url: string, data = {}, config = {}) { return this.client.put(url, data, config); }
  async delete(url: string, config = {}) { return this.client.delete(url, config); }
}

export const api = new APIClient(API_URL);
