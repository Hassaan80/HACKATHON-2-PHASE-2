import {
  SignUpFormData,
  SignInFormData,
  CreateTaskRequest,
  UpdateTaskRequest,
  AuthResponse,
  Task,
  ApiErrorResponse,
  isApiError,
  HttpStatus,
  User,
} from './types';

// ===== Configuration =====

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api';

// ===== Token Management =====

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('auth_token', token);
}

function removeToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('auth_token');
}

// ===== Request Helper =====

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requiresAuth = false, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Attach JWT token if authentication is required
  if (requiresAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    // Handle non-OK responses
    if (!response.ok) {
      const errorData: ApiErrorResponse = await response.json().catch(() => ({
        error: {
          code: 'UNKNOWN_ERROR',
          message: response.statusText || 'An error occurred',
        },
        status: response.status,
      }));

      console.error('API Error:', {
        url,
        status: response.status,
        statusText: response.statusText,
        error: errorData,
      });

      // Handle 401 Unauthorized - redirect to sign-in
      if (response.status === HttpStatus.UNAUTHORIZED) {
        removeToken();
        if (typeof window !== 'undefined') {
          window.location.href = '/signin';
        }
      }

      throw errorData;
    }

    // Handle 204 No Content
    if (response.status === HttpStatus.NO_CONTENT) {
      return {} as T;
    }

    return await response.json();
  } catch (error) {
    console.error('API Network Error:', {
      url,
      error,
    });

    // Network errors or JSON parsing errors
    if (isApiError(error)) {
      throw error;
    }

    // Network error
    const networkError = {
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to server. Please check your internet connection.',
      },
      status: 0,
    } as ApiErrorResponse;
    console.error('Network error details:', networkError);
    throw networkError;
  }
}

// ===== Authentication API =====

// Backend response types (snake_case from Python)
interface BackendUserResponse {
  id: string;
  email: string;
  created_at: string;
  updated_at: string | null;
}

interface BackendTokenResponse {
  access_token: string;
  token_type: string;
}

// Transform backend user to frontend User type
function transformUser(backendUser: BackendUserResponse): User {
  return {
    id: backendUser.id,
    email: backendUser.email,
    createdAt: backendUser.created_at,
    updatedAt: backendUser.updated_at || backendUser.created_at,
  };
}

export const authApi = {
  async signUp(data: SignUpFormData): Promise<AuthResponse> {
    // Signup returns user directly
    const userResponse = await apiRequest<BackendUserResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: data.email,
        password: data.password,
      }),
    });

    // After signup, login to get token
    const tokenResponse = await authApi.signIn({
      email: data.email,
      password: data.password,
    });

    return tokenResponse;
  },

  async signIn(data: SignInFormData): Promise<AuthResponse> {
    // Backend uses OAuth2 form data for login
    const formData = new URLSearchParams();
    formData.append('username', data.email);
    formData.append('password', data.password);

    const url = `${API_BASE_URL}/auth/login`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        detail: 'Login failed',
      }));
      throw {
        error: {
          code: 'AUTH_ERROR',
          message: errorData.detail || 'Invalid credentials',
        },
        status: response.status,
      } as ApiErrorResponse;
    }

    const tokenData: BackendTokenResponse = await response.json();

    // Store token
    setToken(tokenData.access_token);

    // Fetch user profile
    const userResponse = await apiRequest<BackendUserResponse>('/auth/me', {
      requiresAuth: true,
    });

    const user = transformUser(userResponse);

    return {
      data: {
        user,
        token: tokenData.access_token,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 min
      },
      message: 'Login successful',
    };
  },

  async signOut(): Promise<void> {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        requiresAuth: true,
      });
    } finally {
      // Always clear token, even if API call fails
      removeToken();
    }
  },

  async getMe(): Promise<User> {
    const response = await apiRequest<BackendUserResponse>('/auth/me', {
      requiresAuth: true,
    });
    return transformUser(response);
  },
};

// ===== Tasks API =====

// Backend task response (snake_case)
interface BackendTaskResponse {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  created_at: string;
  updated_at: string | null;
}

interface BackendTaskListResponse {
  todos: BackendTaskResponse[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// Transform backend task to frontend Task type
function transformTask(backendTask: BackendTaskResponse): Task {
  return {
    id: backendTask.id,
    userId: backendTask.user_id,
    title: backendTask.title,
    description: backendTask.description || '',
    completed: backendTask.completed,
    createdAt: backendTask.created_at,
    updatedAt: backendTask.updated_at || backendTask.created_at,
  };
}

export const tasksApi = {
  async getTasks(filters?: { completed?: boolean }): Promise<Task[]> {
    const queryParams = new URLSearchParams();
    if (filters?.completed !== undefined) {
      queryParams.append('completed', String(filters.completed));
    }

    const queryString = queryParams.toString();
    const endpoint = `/todos/${queryString ? `?${queryString}` : ''}`;

    const response = await apiRequest<BackendTaskListResponse>(endpoint, {
      method: 'GET',
      requiresAuth: true,
    });

    return response.todos.map(transformTask);
  },

  async getTask(id: string): Promise<Task> {
    const response = await apiRequest<BackendTaskResponse>(`/todos/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });

    return transformTask(response);
  },

  async createTask(data: CreateTaskRequest): Promise<Task> {
    const response = await apiRequest<BackendTaskResponse>('/todos/', {
      method: 'POST',
      body: JSON.stringify({
        title: data.title,
        description: data.description || null,
      }),
      requiresAuth: true,
    });

    return transformTask(response);
  },

  async updateTask(id: string, data: UpdateTaskRequest): Promise<Task> {
    const response = await apiRequest<BackendTaskResponse>(`/todos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: data.title,
        description: data.description,
        completed: data.completed,
      }),
      requiresAuth: true,
    });

    return transformTask(response);
  },

  async toggleTask(id: string, completed: boolean): Promise<Task> {
    const response = await apiRequest<BackendTaskResponse>(`/todos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed }),
      requiresAuth: true,
    });

    return transformTask(response);
  },

  async deleteTask(id: string): Promise<void> {
    await apiRequest(`/todos/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },
};

// ===== API Client Export =====

export const apiClient = {
  auth: authApi,
  tasks: tasksApi,
  // Token management utilities
  getToken,
  setToken,
  removeToken,
};
