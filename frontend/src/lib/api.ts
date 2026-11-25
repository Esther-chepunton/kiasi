/**
 * API client for Kiasi frontend
 */
import axios, { AxiosInstance } from 'axios';


// Fix issue 1: Use default localhost URL if env var not set, allowing npm run dev to work without .env.local file
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
export const AUTH_TOKEN_KEY = 'kiasi_auth_token';
export const REFRESH_TOKEN_KEY = 'kiasi_refresh_token';

interface TokenResponse {
  access: string;
  refresh: string;
}

export function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    console.error('Storage read failed', error);
    return null;
  }
}

// Fix issue 9: Add localStorage quota exceeded error handling
export function writeStorage(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    if (error instanceof Error) {
      const errorMsg = error.message.toLowerCase();
      if (errorMsg.includes('quota') || errorMsg.includes('exceeded')) {
        console.error('localStorage quota exceeded. User data cannot be saved.', error);
        // Optionally dispatch a global event or notification here
        // For now, log it so apps can handle the failure
      }
    }
    console.error('Storage write failed', error);
    return false;
  }
}

export function removeStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error('Storage remove failed', error);
  }
}

class ApiClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add interceptor to include auth token
    this.client.interceptors.request.use((config) => {
      const token = this.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Fix issue 3: Add response interceptor to handle 401 and refresh access token
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;
          try {
            const refreshToken = readStorage(REFRESH_TOKEN_KEY);
            if (!refreshToken) {
              this.clearTokens();
              return Promise.reject(error);
            }
            const response = await this.client.post<TokenResponse>('/token/refresh/', {
              refresh: refreshToken,
            });
            this.setAccessToken(response.data.access, response.data.refresh);
            originalRequest.headers.Authorization = `Bearer ${response.data.access}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            this.clearTokens();
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    this.accessToken = readStorage(AUTH_TOKEN_KEY);
  }

  setAccessToken(token: string, refreshToken?: string) {
    this.accessToken = token;
    // Check if tokens are successfully saved to storage
    const accessSaved = writeStorage(AUTH_TOKEN_KEY, token);
    if (!accessSaved) {
      console.warn('Access token could not be saved to localStorage. You may be logged out after page reload.');
    }
    if (refreshToken) {
      const refreshSaved = writeStorage(REFRESH_TOKEN_KEY, refreshToken);
      if (!refreshSaved) {
        console.warn('Refresh token could not be saved to localStorage. Auto-refresh will not work.');
      }
    }
  }

  getAccessToken(): string | null {
    if (!this.accessToken) this.accessToken = readStorage(AUTH_TOKEN_KEY);
    return this.accessToken;
  }

  clearTokens() {
    this.accessToken = null;
    removeStorage(AUTH_TOKEN_KEY);
    removeStorage(REFRESH_TOKEN_KEY);
  }

  // Auth endpoints
  async login(username: string, password: string): Promise<TokenResponse> {
    const response = await this.client.post<TokenResponse>('/token/', {
      username,
      password,
    });
    this.setAccessToken(response.data.access, response.data.refresh);
    return response.data;
  }

  async register(username: string, password: string): Promise<TokenResponse> {
    const response = await this.client.post<TokenResponse>('/auth/register/', {
      username,
      password,
    });
    this.setAccessToken(response.data.access, response.data.refresh);
    return response.data;
  }

  /** Shared demo account, filled from a fictional M-Pesa statement. No password needed. */
  async demoLogin(): Promise<TokenResponse> {
    const response = await this.client.post<TokenResponse>('/auth/demo/');
    this.setAccessToken(response.data.access, response.data.refresh);
    return response.data;
  }

  /** Link to download a fictional M-Pesa PDF statement for trying the importer. */
  sampleStatementUrl(): string {
    return `${API_URL}/demo/sample-statement/`;
  }

  async logout() {
    this.clearTokens();
  }

  // Transaction endpoints
  async getTransactions(filters?: Record<string, any>) {
    // Fix issue 4: transaction reads bypass browser caches so dashboard data is fresh after login.
    return this.client.get('/transactions/', {
      params: { ...filters, _cacheBust: Date.now() },
    });
  }

  async createTransaction(data: any) {
    return this.client.post('/transactions/', data);
  }

  async deleteTransaction(id: number) {
    return this.client.delete(`/transactions/${id}/`);
  }

  async updateTransaction(id: number, data: Record<string, unknown>) {
    return this.client.patch(`/transactions/${id}/`, data);
  }

  async uploadStatement(file: File, password?: string) {
    const formData = new FormData();
    formData.append('file', file);
    if (password) {
      formData.append('password', password);
    }
    return this.client.post('/transactions/upload-statement/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  /** @deprecated Use uploadStatement */
  async uploadMPesaCSV(file: File) {
    return this.uploadStatement(file);
  }

  async clearTransactions() {
    return this.client.delete('/transactions/clear/');
  }

  async getTransactionSummary(month?: string) {
    // Fix issue 4: summary reads use no-store to avoid stale counts and streak-adjacent totals.
    return this.client.get('/transactions/summary/', {
      params: { month, _cacheBust: Date.now() },
    });
  }

  // Category endpoints
  async getCategories() {
    return this.client.get('/categories/');
  }

  async createCategory(data: any) {
    return this.client.post('/categories/', data);
  }

  // Budget endpoints
  async getBudgets(filters?: Record<string, any>) {
    return this.client.get('/budgets/', { params: filters });
  }

  async createBudget(data: any) {
    return this.client.post('/budgets/', data);
  }

  // Goal endpoints
  async getGoals() {
    return this.client.get('/goals/');
  }

  async createGoal(data: any) {
    return this.client.post('/goals/', data);
  }
}

export const apiClient = new ApiClient();
