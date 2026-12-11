import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface SalesTransaction {
  id: number;
  transactionCode: string;
  customerId: number | null;
  customerName: string;
  category: string;
  toolId: number;
  toolName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  ppnAmount: number;
  grandTotal: number;
  transactionDate: string;
}

export interface SalesTransactionPayload {
  customerId: number | null;
  customerName: string;
  category: string;
  toolId: number;
  toolName: string;
  unitPrice: number;
  quantity: number;
}

/** Tarif PPN 2,5% (harus sama dengan konstanta di backend). */
export const PPN_RATE = 0.025;

@Injectable({ providedIn: 'root' })
export class SalesTransactionService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/salestransactions';

  getAll(): Observable<SalesTransaction[]> {
    return this.http.get<SalesTransaction[]>(this.endpoint);
  }

  create(payload: SalesTransactionPayload): Observable<SalesTransaction> {
    return this.http.post<SalesTransaction>(this.endpoint, payload);
  }

  update(id: number, payload: SalesTransactionPayload): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  bulkDelete(ids: number[]): Observable<{ deleted: number }> {
    return this.http.post<{ deleted: number }>(`${this.endpoint}/bulk-delete`, { ids });
  }
}
