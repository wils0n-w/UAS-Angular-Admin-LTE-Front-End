import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
}

export type CustomerPayload = Omit<Customer, 'id' | 'joinedAt'>;

const STORAGE_KEY = 'lautkita-customer';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/customers';
  private session: Customer | null = this.readSession();

  /** Pelanggan yang sedang masuk di storefront (null jika belum masuk). */
  get currentCustomer(): Customer | null {
    return this.session;
  }

  getAll(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.endpoint);
  }

  register(payload: CustomerPayload): Observable<Customer> {
    return this.http.post<Customer>(this.endpoint, payload)
      .pipe(tap(customer => this.saveSession(customer)));
  }

  login(email: string): Observable<Customer> {
    return this.http.post<Customer>(`${this.endpoint}/login`, { email })
      .pipe(tap(customer => this.saveSession(customer)));
  }

  update(id: number, payload: CustomerPayload): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  logout(): void {
    this.session = null;
    localStorage.removeItem(STORAGE_KEY);
  }

  private saveSession(customer: Customer): void {
    this.session = customer;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customer));
  }

  private readSession(): Customer | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) as Customer : null;
    } catch {
      return null;
    }
  }
}
