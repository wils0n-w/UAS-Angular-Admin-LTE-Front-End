import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FishingTool {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  supplier: string;
  isActive: boolean;
  updatedAt: string;
}

export type FishingToolPayload = Omit<FishingTool, 'id' | 'updatedAt'>;

@Injectable({ providedIn: 'root' })
export class FishingToolService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/fishingtools';

  getAll(): Observable<FishingTool[]> {
    return this.http.get<FishingTool[]>(this.endpoint);
  }

  create(payload: FishingToolPayload): Observable<FishingTool> {
    return this.http.post<FishingTool>(this.endpoint, payload);
  }

  update(id: number, payload: FishingToolPayload): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  bulkDelete(ids: number[]): Observable<{ deleted: number }> {
    return this.http.post<{ deleted: number }>(`${this.endpoint}/bulk-delete`, { ids });
  }
}
