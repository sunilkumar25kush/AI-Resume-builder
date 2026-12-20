import type { SupportCategory, SupportPriority, SupportStatus, SupportTicketReply } from "@/api/admin";
import { apiClient } from "@/api/client";
import type { ApiEnvelope } from "@/types";

export interface UserSupportTicket {
  _id: string;
  referenceId: string;
  name: string;
  email: string;
  category: SupportCategory;
  source: "contact_page" | "app_support";
  topic: string;
  subject: string;
  message: string;
  status: SupportStatus;
  priority: SupportPriority;
  replies: SupportTicketReply[];
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export const supportApi = {
  async listMine(): Promise<UserSupportTicket[]> {
    const res = await apiClient.get<ApiEnvelope<{ tickets: UserSupportTicket[] }>>("/support/mine");
    return res.data.data.tickets;
  },

  async create(payload: {
    category: SupportCategory;
    priority?: SupportPriority;
    subject: string;
    message: string;
  }): Promise<UserSupportTicket> {
    const res = await apiClient.post<ApiEnvelope<{ ticket: UserSupportTicket }>>("/support", payload);
    return res.data.data.ticket;
  },
};
