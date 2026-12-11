import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, map } from 'rxjs';
import { AuthService } from '../auth.service';
import { Customer, CustomerService } from '../customer.service';
import { ADMIN_MENU, PageKey } from './admin-menu';
import { FishingTool, FishingToolPayload, FishingToolService } from '../fishing-tool.service';
import {
  PPN_RATE,
  SalesTransaction,
  SalesTransactionPayload,
  SalesTransactionService
} from '../sales-transaction.service';

type SortDirection = 'asc' | 'desc';
type StatusFilter = 'all' | 'active' | 'inactive';
type BulkTarget = 'tools' | 'transactions';

interface SortState {
  key: string;
  direction: SortDirection;
}

const PRODUCT_CATEGORIES = ['Fishing Rod', 'Fishing Reel', 'Fishing Line', 'Accessories', 'Safety Gear'];

function nextSort(current: SortState, key: string): SortState {
  return current.key === key
    ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
    : { key, direction: 'asc' };
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }

  return String(a ?? '').localeCompare(String(b ?? ''), undefined, { sensitivity: 'base' });
}

function sortRows<T>(rows: T[], sort: SortState): T[] {
  const key = sort.key as keyof T;
  const factor = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => factor * compareValues(a[key], b[key]));
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {
  private readonly toolService = inject(FishingToolService);
  private readonly transactionService = inject(SalesTransactionService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly customerService = inject(CustomerService);

  customers: Customer[] = [];
  isCustomersLoading = true;
  customersError = '';
  private readonly router = inject(Router);

  readonly menuGroups = ADMIN_MENU;
  readonly productCategories = PRODUCT_CATEGORIES;
  readonly ppnPercent = PPN_RATE * 100;

  // ---- Master data: fishing tools ----
  tools: FishingTool[] = [];
  searchTerm = '';
  toolCategoryFilter = '';
  toolStatusFilter: StatusFilter = 'all';
  toolSort: SortState = { key: 'name', direction: 'asc' };
  selectedToolIds = new Set<number>();
  isLoading = true;
  isSaving = false;
  errorMessage = '';
  isModalOpen = false;
  editingTool: FishingTool | null = null;
  deleteCandidate: FishingTool | null = null;

  // ---- Sales transactions ----
  transactions: SalesTransaction[] = [];
  transactionSearch = '';
  transactionCategoryFilter = '';
  transactionSort: SortState = { key: 'transactionDate', direction: 'desc' };
  selectedTransactionIds = new Set<number>();
  isTransactionLoading = true;
  isTransactionSaving = false;
  transactionError = '';
  isTransactionModalOpen = false;
  editingTransaction: SalesTransaction | null = null;
  transactionDeleteCandidate: SalesTransaction | null = null;

  // ---- Bulk delete (shared confirmation dialog) ----
  pendingBulkDelete: BulkTarget | null = null;
  isBulkDeleting = false;

  readonly Math = Math;
  currentPage: PageKey = 'dashboard';
  orderFilter = 'All orders';
  settingsSaved = false;

  readonly toolForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    category: ['', [Validators.required, Validators.maxLength(60)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    supplier: ['', [Validators.required, Validators.maxLength(120)]],
    isActive: [true]
  });

  // Cascading dropdown: Kategori -> Produk (produk difilter berdasarkan kategori yang dipilih).
  readonly transactionForm = this.formBuilder.nonNullable.group({
    customerName: ['', [Validators.required, Validators.maxLength(120)]],
    category: ['', Validators.required],
    toolId: [0, [Validators.required, Validators.min(1)]],
    quantity: [1, [Validators.required, Validators.min(1)]]
  });

  ngOnInit(): void {
    this.loadTools();
    this.loadTransactions();

    this.loadCustomers();

    // Saat kategori berubah, pilihan produk harus direset agar sesuai kategori baru.
    this.transactionForm.controls.category.valueChanges.subscribe(() => {
      this.transactionForm.controls.toolId.setValue(0);
    });
  }

  loadCustomers(): void {
    this.isCustomersLoading = true;
    this.customersError = '';
    this.customerService.getAll()
      .pipe(finalize(() => this.isCustomersLoading = false))
      .subscribe({
        next: customers => this.customers = customers,
        error: () => this.customersError = 'Data pelanggan belum dapat dimuat.'
      });
  }

  /** Jumlah transaksi per pelanggan (dihitung dari data transaksi yang sudah dimuat). */
  orderCountFor(customerId: number): number {
    return this.transactions.filter(item => item.customerId === customerId).length;
  }

  /** Transaksi yang nama pelanggannya cocok dengan akun terdaftar ikut tercatat di riwayat pelanggan. */
  customerIdByName(name: string): number | null {
    const match = this.customers.find(item => item.name.toLowerCase() === name.trim().toLowerCase());
    return match ? match.id : null;
  }

  get currentUser() {
    return this.auth.currentUser;
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  showPage(page: PageKey): void {
    this.currentPage = page;
    this.settingsSaved = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  get pageTitle(): string {
    return {
      dashboard: 'Dashboard',
      inventory: 'Inventory',
      orders: 'Sales orders',
      customers: 'Customers',
      reports: 'Reports',
      settings: 'Settings'
    }[this.currentPage];
  }

  saveSettings(): void {
    this.settingsSaved = true;
  }

  // ================= Fishing tools: filter, sort, stats =================

  get filteredTools(): FishingTool[] {
    const term = this.searchTerm.trim().toLowerCase();
    const rows = this.tools.filter(tool => {
      const matchesTerm = !term || [tool.name, tool.category, tool.supplier]
        .some(value => value.toLowerCase().includes(term));
      const matchesCategory = !this.toolCategoryFilter || tool.category === this.toolCategoryFilter;
      const matchesStatus = this.toolStatusFilter === 'all'
        || (this.toolStatusFilter === 'active') === tool.isActive;
      return matchesTerm && matchesCategory && matchesStatus;
    });

    return sortRows(rows, this.toolSort);
  }

  get totalStock(): number {
    return this.tools.reduce((total, tool) => total + tool.stock, 0);
  }

  get activeTools(): number {
    return this.tools.filter(tool => tool.isActive).length;
  }

  get lowStockCount(): number {
    return this.tools.filter(tool => tool.stock > 0 && tool.stock < 10).length;
  }

  sortTools(key: string): void {
    this.toolSort = nextSort(this.toolSort, key);
  }

  // ================= Sales transactions: filter, sort, stats =================

  get filteredTransactions(): SalesTransaction[] {
    const term = this.transactionSearch.trim().toLowerCase();
    const rows = this.transactions.filter(transaction => {
      const matchesTerm = !term || [transaction.transactionCode, transaction.customerName, transaction.toolName]
        .some(value => value.toLowerCase().includes(term));
      const matchesCategory = !this.transactionCategoryFilter || transaction.category === this.transactionCategoryFilter;
      return matchesTerm && matchesCategory;
    });

    return sortRows(rows, this.transactionSort);
  }

  get totalSubtotal(): number {
    return roundMoney(this.transactions.reduce((total, item) => total + item.subtotal, 0));
  }

  get totalPpn(): number {
    return roundMoney(this.transactions.reduce((total, item) => total + item.ppnAmount, 0));
  }

  get totalGrand(): number {
    return roundMoney(this.transactions.reduce((total, item) => total + item.grandTotal, 0));
  }

  sortTransactions(key: string): void {
    this.transactionSort = nextSort(this.transactionSort, key);
  }

  sortIcon(sort: SortState, key: string): string {
    if (sort.key !== key) {
      return 'bi-arrow-down-up';
    }

    return sort.direction === 'asc' ? 'bi-arrow-up' : 'bi-arrow-down';
  }

  // ================= Bulk selection =================

  get allToolsSelected(): boolean {
    const rows = this.filteredTools;
    return rows.length > 0 && rows.every(tool => this.selectedToolIds.has(tool.id));
  }

  get allTransactionsSelected(): boolean {
    const rows = this.filteredTransactions;
    return rows.length > 0 && rows.every(item => this.selectedTransactionIds.has(item.id));
  }

  toggleTool(id: number): void {
    if (this.selectedToolIds.has(id)) {
      this.selectedToolIds.delete(id);
    } else {
      this.selectedToolIds.add(id);
    }
  }

  toggleAllTools(): void {
    const select = !this.allToolsSelected;
    for (const tool of this.filteredTools) {
      if (select) {
        this.selectedToolIds.add(tool.id);
      } else {
        this.selectedToolIds.delete(tool.id);
      }
    }
  }

  toggleTransaction(id: number): void {
    if (this.selectedTransactionIds.has(id)) {
      this.selectedTransactionIds.delete(id);
    } else {
      this.selectedTransactionIds.add(id);
    }
  }

  toggleAllTransactions(): void {
    const select = !this.allTransactionsSelected;
    for (const item of this.filteredTransactions) {
      if (select) {
        this.selectedTransactionIds.add(item.id);
      } else {
        this.selectedTransactionIds.delete(item.id);
      }
    }
  }

  clearTransactionSelection(): void {
    this.selectedTransactionIds.clear();
  }

  askBulkDelete(target: BulkTarget): void {
    this.pendingBulkDelete = target;
  }

  cancelBulkDelete(): void {
    if (!this.isBulkDeleting) {
      this.pendingBulkDelete = null;
    }
  }

  get pendingBulkCount(): number {
    if (this.pendingBulkDelete === 'tools') {
      return this.selectedToolIds.size;
    }

    return this.pendingBulkDelete === 'transactions' ? this.selectedTransactionIds.size : 0;
  }

  confirmBulkDelete(): void {
    const target = this.pendingBulkDelete;
    if (!target || this.isBulkDeleting) {
      return;
    }

    const ids = target === 'tools'
      ? [...this.selectedToolIds]
      : [...this.selectedTransactionIds];
    const request = target === 'tools'
      ? this.toolService.bulkDelete(ids)
      : this.transactionService.bulkDelete(ids);

    this.isBulkDeleting = true;
    request.pipe(finalize(() => this.isBulkDeleting = false)).subscribe({
      next: () => {
        this.pendingBulkDelete = null;
        if (target === 'tools') {
          this.selectedToolIds.clear();
          this.loadTools();
        } else {
          this.selectedTransactionIds.clear();
          this.loadTransactions();
        }
      },
      error: () => {
        this.pendingBulkDelete = null;
        if (target === 'tools') {
          this.errorMessage = 'The selected fishing tools could not be deleted.';
        } else {
          this.transactionError = 'The selected transactions could not be deleted.';
        }
      }
    });
  }

  // ================= Fishing tools: CRUD =================

  loadTools(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.toolService.getAll()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: tools => {
          this.tools = tools;
          const ids = new Set(tools.map(tool => tool.id));
          this.selectedToolIds = new Set([...this.selectedToolIds].filter(id => ids.has(id)));
        },
        error: () => this.errorMessage = 'Unable to load the fishing tool inventory.'
      });
  }

  openCreateModal(): void {
    this.editingTool = null;
    this.toolForm.reset({ name: '', category: '', price: 0, stock: 0, supplier: '', isActive: true });
    this.isModalOpen = true;
  }

  openEditModal(tool: FishingTool): void {
    this.editingTool = tool;
    this.toolForm.reset({
      name: tool.name,
      category: tool.category,
      price: tool.price,
      stock: tool.stock,
      supplier: tool.supplier,
      isActive: tool.isActive
    });
    this.isModalOpen = true;
  }

  closeModal(): void {
    if (!this.isSaving) {
      this.isModalOpen = false;
    }
  }

  saveTool(): void {
    if (this.toolForm.invalid) {
      this.toolForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    const payload: FishingToolPayload = this.toolForm.getRawValue();
    const request = this.editingTool
      ? this.toolService.update(this.editingTool.id, payload)
      : this.toolService.create(payload).pipe(map(() => undefined));

    request.pipe(finalize(() => this.isSaving = false)).subscribe({
      next: () => {
        this.isModalOpen = false;
        this.loadTools();
      },
      error: () => this.errorMessage = 'The fishing tool could not be saved. Please check the form and try again.'
    });
  }

  askToDelete(tool: FishingTool): void {
    this.deleteCandidate = tool;
  }

  cancelDelete(): void {
    this.deleteCandidate = null;
  }

  confirmDelete(): void {
    if (!this.deleteCandidate) {
      return;
    }

    const id = this.deleteCandidate.id;
    this.toolService.delete(id).subscribe({
      next: () => {
        this.deleteCandidate = null;
        this.loadTools();
      },
      error: () => {
        this.deleteCandidate = null;
        this.errorMessage = 'The fishing tool could not be deleted.';
      }
    });
  }

  // ================= Sales transactions: CRUD =================

  loadTransactions(): void {
    this.isTransactionLoading = true;
    this.transactionError = '';
    this.transactionService.getAll()
      .pipe(finalize(() => this.isTransactionLoading = false))
      .subscribe({
        next: rows => {
          this.transactions = rows;
          const ids = new Set(rows.map(item => item.id));
          this.selectedTransactionIds = new Set([...this.selectedTransactionIds].filter(id => ids.has(id)));
        },
        error: () => this.transactionError = 'Unable to load sales transactions.'
      });
  }

  /** Produk yang ditampilkan pada dropdown kedua, sesuai kategori yang dipilih. */
  get productsForSelectedCategory(): FishingTool[] {
    const category = this.transactionForm.controls.category.value;
    const currentToolId = this.transactionForm.controls.toolId.value;
    if (!category) {
      return [];
    }

    return this.tools.filter(tool => tool.category === category
      && (tool.isActive || tool.id === currentToolId));
  }

  get selectedProduct(): FishingTool | undefined {
    const toolId = this.transactionForm.controls.toolId.value;
    return this.tools.find(tool => tool.id === toolId);
  }

  /** Preview perhitungan; nilai final tetap dihitung ulang oleh server. */
  get transactionPreview(): { unitPrice: number; subtotal: number; ppn: number; total: number } {
    const unitPrice = this.selectedProduct?.price ?? 0;
    const quantity = this.transactionForm.controls.quantity.value || 0;
    const subtotal = roundMoney(unitPrice * quantity);
    const ppn = roundMoney(subtotal * PPN_RATE);
    return { unitPrice, subtotal, ppn, total: roundMoney(subtotal + ppn) };
  }

  openCreateTransaction(): void {
    this.editingTransaction = null;
    this.transactionError = '';
    this.transactionForm.reset({ customerName: '', category: '', toolId: 0, quantity: 1 }, { emitEvent: false });
    this.isTransactionModalOpen = true;
  }

  openEditTransaction(item: SalesTransaction): void {
    this.editingTransaction = item;
    this.transactionError = '';
    this.transactionForm.reset({
      customerName: item.customerName,
      category: item.category,
      toolId: item.toolId,
      quantity: item.quantity
    }, { emitEvent: false });
    this.isTransactionModalOpen = true;
  }

  closeTransactionModal(): void {
    if (!this.isTransactionSaving) {
      this.isTransactionModalOpen = false;
    }
  }

  saveTransaction(): void {
    if (this.transactionForm.invalid) {
      this.transactionForm.markAllAsTouched();
      return;
    }

    const raw = this.transactionForm.getRawValue();
    const product = this.tools.find(tool => tool.id === raw.toolId);
    if (!product) {
      this.transactionError = 'Please select a product from the list.';
      return;
    }

    const payload: SalesTransactionPayload = {
      customerId: this.customerIdByName(raw.customerName),
      customerName: raw.customerName.trim(),
      category: product.category,
      toolId: product.id,
      toolName: product.name,
      unitPrice: product.price,
      quantity: raw.quantity
    };

    this.isTransactionSaving = true;
    this.transactionError = '';
    const request = this.editingTransaction
      ? this.transactionService.update(this.editingTransaction.id, payload)
      : this.transactionService.create(payload).pipe(map(() => undefined));

    request.pipe(finalize(() => this.isTransactionSaving = false)).subscribe({
      next: () => {
        this.isTransactionModalOpen = false;
        this.loadTransactions();
      },
      error: () => this.transactionError = 'The transaction could not be saved. Please check the form and try again.'
    });
  }

  askDeleteTransaction(item: SalesTransaction): void {
    this.transactionDeleteCandidate = item;
  }

  cancelDeleteTransaction(): void {
    this.transactionDeleteCandidate = null;
  }

  confirmDeleteTransaction(): void {
    if (!this.transactionDeleteCandidate) {
      return;
    }

    const id = this.transactionDeleteCandidate.id;
    this.transactionService.delete(id).subscribe({
      next: () => {
        this.transactionDeleteCandidate = null;
        this.loadTransactions();
      },
      error: () => {
        this.transactionDeleteCandidate = null;
        this.transactionError = 'The transaction could not be deleted.';
      }
    });
  }
}
