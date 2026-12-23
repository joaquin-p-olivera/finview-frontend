import api from "./client";

// Gastos fijos: what the user pays every month or every so often.
export const listFixedExpenses = async () => {
  const { data } = await api.get("/fixed-expenses");
  return data;
};

export const createFixedExpense = async (body) => {
  const { data } = await api.post("/fixed-expenses", body);
  return data;
};

export const updateFixedExpense = async (id, body) => {
  const { data } = await api.put(`/fixed-expenses/${id}`, body);
  return data;
};

// Deletes it, or pauses it when it has paid payments: { deleted, paused }
export const deleteFixedExpense = async (id) => {
  const { data } = await api.delete(`/fixed-expenses/${id}`);
  return data;
};

// Payments of a month ("2027-01"); without period, the month the API picks
export const getMonthPayments = async (period) => {
  const { data } = await api.get("/payments", { params: period ? { period } : {} });
  return data;
};

export const payPayment = async (id, body) => {
  const { data } = await api.post(`/payments/${id}/pay`, body);
  return data;
};

export const unpayPayment = async (id) => {
  const { data } = await api.post(`/payments/${id}/unpay`);
  return data;
};

export const updatePayment = async (id, body) => {
  const { data } = await api.patch(`/payments/${id}`, body);
  return data;
};
