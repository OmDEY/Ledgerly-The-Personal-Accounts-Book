const API_BASE_URL = 'http://localhost:5000/api';

// ------------------------------------
// Helper: Authenticated fetch
// ------------------------------------
const authFetch = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Don't set Content-Type for FormData (browser sets boundary automatically)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(url, { ...options, headers });
    
    // Handle 401 — token expired or invalid
    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      return { success: false, message: 'Session expired. Please log in again.' };
    }

    return await response.json();
  } catch (err) {
    return { success: false, message: 'Unable to connect to server.' };
  }
};

// ------------------------------------
// Auth endpoints
// ------------------------------------
export const userSignup = async (name, email, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (data.success && data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    }

    return data;
  } catch (err) {
    return { success: false, message: 'Unable to connect to server.' };
  }
};

export const userLogin = async (email, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (data.success && data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    }

    return data;
  } catch (err) {
    return { success: false, message: 'Unable to connect to server.' };
  }
};

// ------------------------------------
// Transaction endpoints
// ------------------------------------

/**
 * Get paginated, filterable transactions
 * @param {Object} filters - { page, limit, startDate, endDate, category, source, direction, account, search, sortBy, sortOrder }
 */
export const getTransactions = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });

  return authFetch(`${API_BASE_URL}/transactions?${params.toString()}`);
};

/**
 * Get review queue items
 */
export const getReviewQueue = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });

  return authFetch(`${API_BASE_URL}/transactions/review-queue?${params.toString()}`);
};

/**
 * Update a single transaction
 */
export const updateTransaction = async (id, data) => {
  return authFetch(`${API_BASE_URL}/transactions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
};

/**
 * Add a manual transaction
 */
export const addManualTransaction = async (data) => {
  return authFetch(`${API_BASE_URL}/transactions/manual`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

/**
 * Delete a single transaction
 */
export const deleteTransaction = async (id) => {
  return authFetch(`${API_BASE_URL}/transactions/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Bulk delete transactions
 */
export const bulkDeleteTransactions = async (ids) => {
  return authFetch(`${API_BASE_URL}/transactions/bulk-delete`, {
    method: 'DELETE',
    body: JSON.stringify({ ids }),
  });
};

/**
 * Bulk update transactions (re-categorize, approve)
 */
export const bulkUpdateTransactions = async (ids, data) => {
  return authFetch(`${API_BASE_URL}/transactions/bulk-update`, {
    method: 'PATCH',
    body: JSON.stringify({ ids, ...data }),
  });
};

/**
 * Import CSV file
 */
export const importCSV = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  return authFetch(`${API_BASE_URL}/transactions/import-csv`, {
    method: 'POST',
    body: formData,
  });
};

/**
 * Export transactions as CSV (returns blob)
 */
export const exportCSV = async (filters = {}) => {
  const token = localStorage.getItem('token');
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value);
    }
  });

  try {
    const response = await fetch(`${API_BASE_URL}/transactions/export-csv?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return { success: false, message: 'Export failed.' };
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ledgerly_transactions.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);

    return { success: true };
  } catch (err) {
    return { success: false, message: 'Unable to export.' };
  }
};

/**
 * Get all categories (default + custom)
 */
export const getCategories = async () => {
  return authFetch(`${API_BASE_URL}/transactions/categories`);
};

/**
 * Create a custom category
 */
export const createCategory = async (name, icon) => {
  return authFetch(`${API_BASE_URL}/transactions/categories`, {
    method: 'POST',
    body: JSON.stringify({ name, icon }),
  });
};

// ------------------------------------
// Goal endpoints
// ------------------------------------

export const getGoals = async () => {
  return authFetch(`${API_BASE_URL}/goals`);
};

export const getGoal = async (id) => {
  return authFetch(`${API_BASE_URL}/goals/${id}`);
};

export const createGoal = async (data) => {
  return authFetch(`${API_BASE_URL}/goals`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const updateGoal = async (id, data) => {
  return authFetch(`${API_BASE_URL}/goals/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
};

export const deleteGoal = async (id) => {
  return authFetch(`${API_BASE_URL}/goals/${id}`, {
    method: 'DELETE',
  });
};

export const addGoalContribution = async (id, amount, date) => {
  return authFetch(`${API_BASE_URL}/goals/${id}/contributions`, {
    method: 'POST',
    body: JSON.stringify({ amount, date }),
  });
};

// ------------------------------------
// Loan/Debts endpoints
// ------------------------------------

export const getLoans = async () => {
  return authFetch(`${API_BASE_URL}/loans`);
};

export const getLoan = async (id) => {
  return authFetch(`${API_BASE_URL}/loans/${id}`);
};

export const createLoan = async (data) => {
  return authFetch(`${API_BASE_URL}/loans`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const simulatePrepayment = async (id, lumpSumAmount) => {
  return authFetch(`${API_BASE_URL}/loans/${id}/simulate-prepayment`, {
    method: 'POST',
    body: JSON.stringify({ lumpSumAmount }),
  });
};

export const getLinkedTransactions = async (id) => {
  return authFetch(`${API_BASE_URL}/loans/${id}/linked-transactions`);
};

// ------------------------------------
// Forecast endpoints
// ------------------------------------

export const getCashFlowForecast = async (horizon = 90, scenarioAmount = null, scenarioDate = null) => {
  const params = new URLSearchParams({ horizon: String(horizon) });
  if (scenarioAmount !== null) params.append('scenarioAmount', String(scenarioAmount));
  if (scenarioDate) params.append('scenarioDate', scenarioDate);
  return authFetch(`${API_BASE_URL}/forecast/cashflow?${params.toString()}`);
};

// ------------------------------------
// Net Worth endpoints
// ------------------------------------

export const getNetWorthAssets = async () => {
  return authFetch(`${API_BASE_URL}/networth/assets`);
};

export const createNetWorthAsset = async (data) => {
  return authFetch(`${API_BASE_URL}/networth/assets`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const getNetWorthHistory = async () => {
  return authFetch(`${API_BASE_URL}/networth/history`);
};

// ------------------------------------
// Statements endpoints
// ------------------------------------

/**
 * Get list of all monthly statements (auto-generated from transaction data)
 */
export const getStatements = async () => {
  return authFetch(`${API_BASE_URL}/statements`);
};

/**
 * Download a monthly statement as CSV
 * @param {string} id - "YYYY-MM"
 */
export const downloadStatement = async (id) => {
  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`${API_BASE_URL}/statements/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) return { success: false, message: 'Download failed.' };

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerly_statement_${id}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    return { success: true };
  } catch (err) {
    return { success: false, message: 'Unable to download statement.' };
  }
};

// ------------------------------------
// Custom Reports endpoints
// ------------------------------------

/**
 * Generate a custom date-range report
 * @param {string} startDate - ISO date string
 * @param {string} endDate   - ISO date string
 * @param {string} groupBy   - "category" | "merchant"
 */
export const generateCustomReport = async (startDate, endDate, groupBy = 'category') => {
  return authFetch(`${API_BASE_URL}/reports/custom`, {
    method: 'POST',
    body: JSON.stringify({ startDate, endDate, groupBy }),
  });
};

// ------------------------------------
// Household endpoints
// ------------------------------------

/** Get household + members + shared expenses + goals */
export const getHousehold = async () => {
  return authFetch(`${API_BASE_URL}/household/members`);
};

/** Invite a member by email */
export const inviteHouseholdMember = async (email) => {
  return authFetch(`${API_BASE_URL}/household/invite`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
};

/** Remove a member */
export const removeHouseholdMember = async (memberId) => {
  return authFetch(`${API_BASE_URL}/household/members/${memberId}`, {
    method: 'DELETE',
  });
};

/** Toggle goal sharing */
export const updateGoalSharing = async (goalId, isShared) => {
  return authFetch(`${API_BASE_URL}/household/goals/${goalId}/sharing`, {
    method: 'PATCH',
    body: JSON.stringify({ isShared }),
  });
};

/** Get all shared expenses */
export const getSharedExpenses = async () => {
  return authFetch(`${API_BASE_URL}/household/expenses`);
};

/** Create a shared expense */
export const createSharedExpense = async (data) => {
  return authFetch(`${API_BASE_URL}/household/expenses`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

/** Update expense split config */
export const updateExpenseSplit = async (id, data) => {
  return authFetch(`${API_BASE_URL}/household/expenses/${id}/split`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
};

/** Delete a shared expense */
export const deleteSharedExpense = async (id) => {
  return authFetch(`${API_BASE_URL}/household/expenses/${id}`, {
    method: 'DELETE',
  });
};

// ------------------------------------
// Settings endpoints
// ------------------------------------

export const getSettingsProfile = async () => authFetch(`${API_BASE_URL}/settings/profile`);

export const updateSettingsProfile = async (data) =>
  authFetch(`${API_BASE_URL}/settings/profile`, { method: 'PATCH', body: JSON.stringify(data) });

export const changePassword = async (currentPassword, newPassword) =>
  authFetch(`${API_BASE_URL}/settings/security/change-password`, {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });

export const exportAccountData = async () => {
  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`${API_BASE_URL}/settings/privacy/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return { success: false, message: 'Export failed.' };
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgerly_data_export_${Date.now()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    window.URL.revokeObjectURL(url);
    return { success: true };
  } catch { return { success: false, message: 'Export failed.' }; }
};

export const deleteAccount = async (password) =>
  authFetch(`${API_BASE_URL}/settings/privacy/delete-account`, {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });

export const getSettingsCategories = async () => authFetch(`${API_BASE_URL}/settings/categories`);

export const deleteSettingsCategory = async (id) =>
  authFetch(`${API_BASE_URL}/settings/categories/${id}`, { method: 'DELETE' });

export const getMerchantRules = async () =>
  authFetch(`${API_BASE_URL}/settings/categories/merchant-rules`);

export const deleteMerchantRule = async (merchant) =>
  authFetch(`${API_BASE_URL}/settings/categories/merchant-rules/${encodeURIComponent(merchant)}`, {
    method: 'DELETE',
  });