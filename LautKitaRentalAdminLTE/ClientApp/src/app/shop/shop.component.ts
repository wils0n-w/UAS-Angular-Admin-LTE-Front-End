import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Customer, CustomerService } from '../customer.service';
import { FishingTool, FishingToolService } from '../fishing-tool.service';
import {
  PPN_RATE,
  SalesTransaction,
  SalesTransactionPayload,
  SalesTransactionService
} from '../sales-transaction.service';

interface CartLine {
  toolId: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  stock: number;
}

const CART_STORAGE_KEY = 'lautkita-cart';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.css'
})
export class ShopComponent implements OnInit {
  private readonly toolService = inject(FishingToolService);
  private readonly transactionService = inject(SalesTransactionService);
  private readonly customerService = inject(CustomerService);
  private readonly formBuilder = inject(FormBuilder);

  readonly ppnPercent = PPN_RATE * 100;
  readonly categories = ['Fishing Rod', 'Fishing Reel', 'Fishing Line', 'Accessories', 'Safety Gear'];

  // ---- Katalog ----
  products: FishingTool[] = [];
  isLoading = true;
  loadError = '';
  searchTerm = '';
  selectedCategory = '';

  // ---- Keranjang & checkout ----
  cart: CartLine[] = this.readCart();
  isCheckingOut = false;
  checkoutError = '';
  placedOrders: SalesTransaction[] | null = null;

  // ---- Akun pelanggan ----
  isAccountBusy = false;
  accountError = '';
  accountMessage = '';
  orders: SalesTransaction[] = [];
  isOrdersLoading = false;

  readonly registerForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.maxLength(30)]]
  });

  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  get customer(): Customer | null {
    return this.customerService.currentCustomer;
  }

  ngOnInit(): void {
    this.loadProducts();
    if (this.customer) {
      this.loadOrders();
    }
  }

  // ---------- Katalog ----------

  loadProducts(): void {
    this.isLoading = true;
    this.loadError = '';
    this.toolService.getAll()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: tools => {
          // Customer hanya melihat produk aktif yang stoknya tersedia.
          this.products = tools.filter(tool => tool.isActive && tool.stock > 0);
          this.syncCartWithCatalog();
        },
        error: () => this.loadError = 'Katalog belum dapat dimuat. Silakan coba beberapa saat lagi.'
      });
  }

  get filteredProducts(): FishingTool[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.products.filter(tool => {
      const matchesCategory = !this.selectedCategory || tool.category === this.selectedCategory;
      const matchesTerm = !term || [tool.name, tool.category, tool.supplier]
        .some(value => value.toLowerCase().includes(term));
      return matchesCategory && matchesTerm;
    });
  }

  // ---------- Keranjang ----------

  get cartCount(): number {
    return this.cart.reduce((total, line) => total + line.quantity, 0);
  }

  get subtotal(): number {
    return roundMoney(this.cart.reduce((total, line) => total + line.price * line.quantity, 0));
  }

  get ppn(): number {
    return roundMoney(this.subtotal * PPN_RATE);
  }

  get grandTotal(): number {
    return roundMoney(this.subtotal + this.ppn);
  }

  quantityInCart(toolId: number): number {
    return this.cart.find(line => line.toolId === toolId)?.quantity ?? 0;
  }

  addToCart(tool: FishingTool): void {
    const line = this.cart.find(item => item.toolId === tool.id);
    if (line) {
      if (line.quantity < line.stock) {
        line.quantity++;
      }
    } else {
      this.cart = [...this.cart, {
        toolId: tool.id,
        name: tool.name,
        category: tool.category,
        price: tool.price,
        quantity: 1,
        stock: tool.stock
      }];
    }
    this.saveCart();
  }

  changeQuantity(line: CartLine, delta: number): void {
    line.quantity = Math.min(line.stock, Math.max(1, line.quantity + delta));
    this.saveCart();
  }

  removeLine(line: CartLine): void {
    this.cart = this.cart.filter(item => item !== line);
    this.saveCart();
  }

  clearCart(): void {
    this.cart = [];
    this.saveCart();
  }

  // ---------- Checkout (wajib login) ----------

  placeOrder(): void {
    const customer = this.customer;
    if (!customer || this.cart.length === 0 || this.isCheckingOut) {
      return;
    }

    const requests = this.cart.map(line => {
      const payload: SalesTransactionPayload = {
        customerId: customer.id,
        customerName: customer.name,
        category: line.category,
        toolId: line.toolId,
        toolName: line.name,
        unitPrice: line.price,
        quantity: line.quantity
      };
      return this.transactionService.create(payload);
    });

    this.isCheckingOut = true;
    this.checkoutError = '';
    forkJoin(requests)
      .pipe(finalize(() => this.isCheckingOut = false))
      .subscribe({
        next: orders => {
          this.placedOrders = orders;
          this.cart = [];
          this.saveCart();
          this.loadOrders();
        },
        error: () => this.checkoutError = 'Pesanan belum dapat diproses. Sebagian item mungkin sudah tercatat, silakan periksa Riwayat Pesanan sebelum memesan ulang.'
      });
  }

  get placedTotal(): number {
    return roundMoney((this.placedOrders ?? []).reduce((total, order) => total + order.grandTotal, 0));
  }

  startNewOrder(): void {
    this.placedOrders = null;
    this.checkoutError = '';
    this.loadProducts();
  }

  // ---------- Akun pelanggan ----------

  register(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const raw = this.registerForm.getRawValue();
    this.isAccountBusy = true;
    this.accountError = '';
    this.accountMessage = '';
    this.customerService.register({ name: raw.name.trim(), email: raw.email.trim(), phone: raw.phone.trim() })
      .pipe(finalize(() => this.isAccountBusy = false))
      .subscribe({
        next: customer => {
          this.registerForm.reset({ name: '', email: '', phone: '' });
          this.accountMessage = `Akun berhasil dibuat. Selamat datang, ${customer.name}!`;
          this.loadOrders();
        },
        error: (error: HttpErrorResponse) => this.accountError = error.status === 409
          ? 'Email sudah terdaftar. Silakan masuk dengan email tersebut.'
          : 'Akun belum dapat dibuat. Silakan coba lagi.'
      });
  }

  login(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isAccountBusy = true;
    this.accountError = '';
    this.accountMessage = '';
    this.customerService.login(this.loginForm.getRawValue().email.trim())
      .pipe(finalize(() => this.isAccountBusy = false))
      .subscribe({
        next: customer => {
          this.loginForm.reset({ email: '' });
          this.accountMessage = `Selamat datang kembali, ${customer.name}!`;
          this.loadOrders();
        },
        error: (error: HttpErrorResponse) => this.accountError = error.status === 404
          ? 'Email belum terdaftar. Silakan daftar akun baru terlebih dahulu.'
          : 'Masuk belum dapat diproses. Silakan coba lagi.'
      });
  }

  logout(): void {
    this.customerService.logout();
    this.orders = [];
    this.accountMessage = 'Kamu sudah keluar dari akun.';
    this.accountError = '';
  }

  /** Riwayat pesanan: transaksi yang tercatat atas nama pelanggan yang sedang masuk. */
  loadOrders(): void {
    const customer = this.customer;
    if (!customer) {
      this.orders = [];
      return;
    }

    this.isOrdersLoading = true;
    this.transactionService.getAll()
      .pipe(finalize(() => this.isOrdersLoading = false))
      .subscribe({
        next: rows => this.orders = rows.filter(row => row.customerId === customer.id),
        error: () => this.accountError = 'Riwayat pesanan belum dapat dimuat.'
      });
  }

  get orderTotal(): number {
    return roundMoney(this.orders.reduce((total, order) => total + order.grandTotal, 0));
  }

  // ---------- Penyimpanan lokal (keranjang) ----------

  private readCart(): CartLine[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) as CartLine[] : [];
    } catch {
      return [];
    }
  }

  private saveCart(): void {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.cart));
  }

  /** Menyesuaikan keranjang dengan katalog terbaru (produk habis/nonaktif dihapus, qty dibatasi stok). */
  private syncCartWithCatalog(): void {
    const byId = new Map(this.products.map(tool => [tool.id, tool]));
    this.cart = this.cart
      .filter(line => byId.has(line.toolId))
      .map(line => {
        const tool = byId.get(line.toolId)!;
        return {
          ...line,
          name: tool.name,
          price: tool.price,
          stock: tool.stock,
          quantity: Math.min(line.quantity, tool.stock)
        };
      });
    this.saveCart();
  }
}
