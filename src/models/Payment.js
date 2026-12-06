import { cleanText, requireId, run } from "./queryUtils.js";

const fromRow = (row) => row && ({
  ...row,
  clientId: row.client_id,
  eventId: row.event_id,
  date: row.payment_date,
  createdAt: row.created_at,
});

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
}).format(value || 0);

export function createPaymentModel(supabase) {
  const table = () => supabase.from("payments");

  const getEventBalance = async (eventId) => {
    const id = requireId(eventId, "eventId");
    const event = await run(supabase.from("events").select("id, client_id, budget").eq("id", id).single());
    const rows = await run(table().select("amount").eq("event_id", id));
    const paidAmount = rows.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    const totalCost = Number(event.budget || 0);
    return {
      eventId: event.id,
      clientId: event.client_id,
      totalCost,
      paidAmount,
      pendingAmount: Math.max(totalCost - paidAmount, 0),
    };
  };

  const toRow = (payment, clientId) => {
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Payment amount must be greater than zero.");
    return {
      client_id: payment.clientId || payment.client_id || clientId,
      event_id: payment.eventId || payment.event_id,
      amount,
      payment_date: payment.date || payment.paymentDate || payment.payment_date,
      method: payment.method || "UPI",
      reference: cleanText(payment.reference) || null,
      notes: cleanText(payment.notes) || null,
    };
  };

  return {
    async list({ clientId, eventId } = {}) {
      let query = table().select("*").order("payment_date", { ascending: false });
      if (clientId) query = query.eq("client_id", clientId);
      if (eventId) query = query.eq("event_id", eventId);
      return (await run(query)).map(fromRow);
    },

    async getById(id) {
      return fromRow(await run(table().select("*").eq("id", requireId(id)).single()));
    },

    getEventBalance,

    async create(payment) {
      const balance = await getEventBalance(payment.eventId || payment.event_id);
      const payload = toRow(payment, balance.clientId);
      if (payload.client_id !== balance.clientId) throw new Error("The selected client does not match this event.");
      if (payload.amount > balance.pendingAmount) {
        throw new Error(`Payment exceeds the pending balance of ${money(balance.pendingAmount)}.`);
      }
      return fromRow(await run(table().insert(payload).select("*").single()));
    },

    async update(id, changes) {
      const current = await this.getById(requireId(id));
      const eventId = changes.eventId || changes.event_id || current.eventId;
      const balance = await getEventBalance(eventId);
      const amount = Number(changes.amount ?? current.amount);
      const pendingWithoutCurrent = balance.pendingAmount
        + (String(eventId) === String(current.eventId) ? Number(current.amount) : 0);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Payment amount must be greater than zero.");
      if (amount > pendingWithoutCurrent) throw new Error(`Payment exceeds the pending balance of ${money(pendingWithoutCurrent)}.`);

      const payload = toRow({ ...current, ...changes, eventId, clientId: balance.clientId }, balance.clientId);
      return fromRow(await run(table().update(payload).eq("id", id).select("*").single()));
    },

    async remove(id) {
      await run(table().delete().eq("id", requireId(id)));
      return true;
    },
  };
}
