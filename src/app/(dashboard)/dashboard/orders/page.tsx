"use client";

import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  ColDef,
  GridReadyEvent,
  GridApi,
  RowDoubleClickedEvent,
  ICellRendererParams,
} from "ag-grid-community";
import {
  X,
  Search,
  Columns3,
  Download,
  Calendar,
  ChevronDown,
  RotateCcw,
  Copy,
  Check,
  MoreVertical,
  CreditCard,
  Truck,
  Receipt,
  User,
  Package,
  FileJson,
  LayoutList,
  TrendingUp,
  Clock,
  AlertCircle,
  Sparkles,
  SlidersHorizontal,
  Inbox,
} from "lucide-react";

ModuleRegistry.registerModules([AllCommunityModule]);

/* ============================================================
   TYPES
   ============================================================ */

interface Address {
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  country: string | null;
  zip: string | null;
  phone: string | null;
  name: string | null;
  province_code: string | null;
  country_code: string | null;
}

interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
  verified_email: boolean;
  state: "enabled" | "disabled";
  default_address: Address | null;
}

interface LineItem {
  id: number;
  title: string;
  name: string;
  sku: string | null;
  product_id: number;
  variant_id: number;
  variant_title: string | null;
  vendor: string | null;
  quantity: number;
  current_quantity: number;
  fulfillable_quantity: number;
  price: string;
  total_discount: string;
  fulfillment_status: string | null;
  grams: number;
  requires_shipping: boolean;
  taxable: boolean;
}

interface ShippingLine {
  id: number;
  title: string;
  code: string;
  price: string;
  discounted_price: string;
  price_set?: unknown;
  current_discounted_price_set?: unknown;
}

interface DiscountCode {
  code: string;
  amount: string;
  type: string;
}

interface NoteAttribute {
  name: string;
  value: string;
}

interface ShopifyOrder {
  id: number;
  name: string;
  order_number: number;
  confirmation_number: string | null;
  email: string;
  contact_email: string | null;
  created_at: string;
  updated_at: string;
  processed_at: string | null;
  currency: string;
  presentment_currency: string;
  financial_status: string;
  fulfillment_status: string | null;
  current_subtotal_price: string;
  current_total_discounts: string;
  current_total_price: string;
  current_total_tax: string;
  total_outstanding: string;
  total_tax: string;
  total_price: string;
  total_discounts: string;
  subtotal_price: string;
  total_weight: number;
  tags: string;
  note: string | null;
  source_name: string;
  payment_gateway_names: string[];
  discount_codes: DiscountCode[];
  note_attributes: NoteAttribute[];
  customer: Customer;
  billing_address: Address | null;
  shipping_address: Address | null;
  line_items: LineItem[];
  shipping_lines: ShippingLine[];
  current_shipping_price_set?: unknown;
  total_shipping_price_set?: unknown;
}

interface OrderRow {
  _order: ShopifyOrder;
  id: number;
  name: string;
  order_number: number;
  confirmation_number: string | null;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  city: string;
  products_summary: string;
  products_titles: string;
  total_quantity: number;
  current_total_price: string;
  currency: string;
  payment_gateway: string;
  financial_status: string;
  fulfillment_status: string;
  source_name: string;
  tags: string;
  note: string;
  total_outstanding: string;
  current_total_discounts: string;
  current_total_tax: string;
  total_shipping: string;
  total_weight: number;
  buyer_accepts_marketing: string;
  verified_email: string;
  customer_id: number;
  customer_created_at: string;
  billing_city: string;
  shipping_city: string;
  country: string;
  province: string;
  zip: string;
  first_sku: string;
  first_vendor: string;
  first_variant: string;
  discount_codes: string;
  note_area: string;
  note_zone: string;
}

/* ============================================================
   FILTER TYPES
   ============================================================ */

type DatePreset = "allTime" | "custom";

interface NumericRange {
  min: string;
  max: string;
}

interface Filters {
  datePreset: DatePreset;
  customFrom: string;
  customTo: string;
  financialStatus: string[];
  fulfillmentStatus: string[];
  paymentGateway: string[];
  sourceName: string[];
  customerState: string[];
  billingCountry: string[];
  shippingCountry: string[];
  city: string[];
  vendor: string[];
  productTitle: string[];
  tags: string[];
  discountCode: string[];
  currency: string[];
  buyerAcceptsMarketing: string[];
  verifiedEmail: string[];
  priceRange: NumericRange;
  outstandingRange: NumericRange;
  discountRange: NumericRange;
  quantityRange: NumericRange;
}

const emptyFilters: Filters = {
  datePreset: "allTime",
  customFrom: "",
  customTo: "",
  financialStatus: [],
  fulfillmentStatus: [],
  paymentGateway: [],
  sourceName: [],
  customerState: [],
  billingCountry: [],
  shippingCountry: [],
  city: [],
  vendor: [],
  productTitle: [],
  tags: [],
  discountCode: [],
  currency: [],
  buyerAcceptsMarketing: [],
  verifiedEmail: [],
  priceRange: { min: "", max: "" },
  outstandingRange: { min: "", max: "" },
  discountRange: { min: "", max: "" },
  quantityRange: { min: "", max: "" },
};

/* ============================================================
   HELPERS
   ============================================================ */

function formatMoney(amount: string | number, currency: string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return `${currency} 0.00`;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function capitalize(s: string | null | undefined): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
}

function getStatusColor(status: string | null): string {
  if (!status) return "bg-slate-100 text-slate-600 border-slate-200";
  switch (status) {
    case "paid":
    case "fulfilled":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "pending":
    case "unfulfilled":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "refunded":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "partially_paid":
    case "partial":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "voided":
      return "bg-slate-100 text-slate-500 border-slate-200";
    case "restocked":
      return "bg-violet-50 text-violet-700 border-violet-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

function getNoteAttr(order: ShopifyOrder, name: string): string {
  const attr = order.note_attributes.find(
    (a) => a.name.toLowerCase() === name.toLowerCase()
  );
  return attr?.value ?? "";
}

function buildOrderRow(o: ShopifyOrder): OrderRow {
  const firstItem = o.line_items[0];
  const productTitles = o.line_items.map((li) => li.title).join(", ");
  const firstTitle = firstItem?.title ?? "";
  const moreCount = o.line_items.length - 1;
  const summary =
    moreCount > 0 ? `${firstTitle} +${moreCount} more` : firstTitle;

  const totalQty = o.line_items.reduce((sum, li) => sum + li.quantity, 0);
  const shippingPrice =
    o.shipping_lines?.reduce(
      (s, sl) => s + parseFloat(sl.discounted_price || sl.price || "0"),
      0
    ) ?? 0;

  return {
    _order: o,
    id: o.id,
    name: o.name,
    order_number: o.order_number,
    confirmation_number: o.confirmation_number,
    created_at: o.created_at,
    customer_name: o.customer
      ? `${o.customer.first_name} ${o.customer.last_name}`.trim()
      : "Guest",
    customer_email: o.email || o.customer?.email || "",
    customer_phone:
      o.billing_address?.phone || o.customer?.phone || o.shipping_address?.phone || "",
    city:
      getNoteAttr(o, "City") ||
      o.shipping_address?.city ||
      o.billing_address?.city ||
      "",
    products_summary: summary,
    products_titles: productTitles,
    total_quantity: totalQty,
    current_total_price: o.current_total_price,
    currency: o.currency,
    payment_gateway: o.payment_gateway_names?.[0] ?? "—",
    financial_status: o.financial_status,
    fulfillment_status: o.fulfillment_status ?? "unfulfilled",
    source_name: o.source_name,
    tags: o.tags,
    note: o.note ?? "",
    total_outstanding: o.total_outstanding,
    current_total_discounts: o.current_total_discounts,
    current_total_tax: o.current_total_tax,
    total_shipping: shippingPrice.toFixed(2),
    total_weight: o.total_weight,
    buyer_accepts_marketing: (o.customer as Customer & { buyer_accepts_marketing?: boolean })
      ?.buyer_accepts_marketing
      ? "Yes"
      : "No",
    verified_email: o.customer?.verified_email ? "Yes" : "No",
    customer_id: o.customer?.id ?? 0,
    customer_created_at: o.customer?.created_at ?? "",
    billing_city: o.billing_address?.city ?? "",
    shipping_city: o.shipping_address?.city ?? "",
    country:
      o.shipping_address?.country || o.billing_address?.country || "",
    province:
      o.shipping_address?.province || o.billing_address?.province || "",
    zip: o.shipping_address?.zip || o.billing_address?.zip || "",
    first_sku: firstItem?.sku ?? "",
    first_vendor: firstItem?.vendor ?? "",
    first_variant: firstItem?.variant_title ?? "",
    discount_codes: o.discount_codes?.map((d) => d.code).join(", ") ?? "",
    note_area: getNoteAttr(o, "Area"),
    note_zone: getNoteAttr(o, "Zone"),
  };
}

function matchesRange(value: number, range: NumericRange): boolean {
  const min = range.min !== "" ? parseFloat(range.min) : null;
  const max = range.max !== "" ? parseFloat(range.max) : null;
  if (min !== null && !isNaN(min) && value < min) return false;
  if (max !== null && !isNaN(max) && value > max) return false;
  return true;
}

function multiMatch(value: string, selected: string[]): boolean {
  if (selected.length === 0) return true;
  return selected.includes(value);
}

/* ============================================================
   DUMMY DATA
   ============================================================ */

const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Hyderabad"];
const VENDORS = ["Nike", "Adidas", "Puma", "Levi's", "Zara", "H&M", "Uniqlo", "Reebok"];
const PRODUCTS = [
  { title: "Air Max 270", vendor: "Nike", sku: "NK-AM270", price: "12000.00" },
  { title: "Ultraboost 22", vendor: "Adidas", sku: "AD-UB22", price: "18000.00" },
  { title: "Classic Leather", vendor: "Reebok", sku: "RB-CL01", price: "9500.00" },
  { title: "Slim Fit Jeans", vendor: "Levi's", sku: "LV-SFJ", price: "6500.00" },
  { title: "Basic Tee", vendor: "H&M", sku: "HM-BT01", price: "2500.00" },
  { title: "Puma Suede", vendor: "Puma", sku: "PM-SU01", price: "11000.00" },
  { title: "Floral Dress", vendor: "Zara", sku: "ZR-FD01", price: "8500.00" },
  { title: "Air Force 1", vendor: "Nike", sku: "NK-AF1", price: "14000.00" },
];
const GATEWAYS = ["COD", "Credit Card", "BaadMay", "JazzCash", "EasyPaisa", "Bank Transfer"];
const FIN_STATUS = ["paid", "pending", "refunded", "partially_paid", "voided"];
const FUL_STATUS = ["fulfilled", "unfulfilled", "partial", "restocked", null];
const SOURCES = ["web", "pos", "mobile"];
const DISCOUNTS = ["SAVE10", "WELCOME15", "SUMMER20", "VIP25", ""];

function makeDummyOrders(count: number): ShopifyOrder[] {
  const orders: ShopifyOrder[] = [];
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

  for (let i = 0; i < count; i++) {
    const city = pick(CITIES);
    const itemCount = Math.floor(rnd() * 3) + 1;
    const lineItems: LineItem[] = [];
    for (let j = 0; j < itemCount; j++) {
      const p = pick(PRODUCTS);
      const qty = Math.floor(rnd() * 3) + 1;
      lineItems.push({
        id: 10000 + i * 10 + j,
        title: p.title,
        name: `${p.title} - Default`,
        sku: p.sku,
        product_id: 8000 + j,
        variant_id: 9000 + j,
        variant_title: pick(["S", "M", "L", "XL", "Default"]),
        vendor: p.vendor,
        quantity: qty,
        current_quantity: qty,
        fulfillable_quantity: rnd() > 0.3 ? qty : 0,
        price: p.price,
        total_discount: rnd() > 0.7 ? "500.00" : "0.00",
        fulfillment_status: pick(["fulfilled", "unfulfilled", null]),
        grams: Math.floor(rnd() * 2000),
        requires_shipping: true,
        taxable: true,
      });
    }
    const subtotal = lineItems.reduce(
      (s, li) => s + parseFloat(li.price) * li.quantity,
      0
    );
    const discount = lineItems.reduce((s, li) => s + parseFloat(li.total_discount), 0);
    const shipping = pick([0, 200, 300, 500]);
    const tax = subtotal * 0.05;
    const total = subtotal - discount + shipping + tax;
    const finStatus = pick(FIN_STATUS);
    const fulStatus = pick(FUL_STATUS);
    const daysAgo = Math.floor(rnd() * 300);
    const created = new Date(2025, 0, 1);
    created.setDate(created.getDate() + daysAgo);
    created.setHours(Math.floor(rnd() * 24), Math.floor(rnd() * 60));
    const createdAt = created.toISOString();

    orders.push({
      id: 5000 + i,
      name: `#${1001 + i}`,
      order_number: 1001 + i,
      confirmation_number: `CNF-${2000 + i}`,
      email: `customer${i}@example.com`,
      contact_email: `customer${i}@example.com`,
      created_at: createdAt,
      updated_at: createdAt,
      processed_at: createdAt,
      currency: "PKR",
      presentment_currency: "PKR",
      financial_status: finStatus,
      fulfillment_status: fulStatus,
      current_subtotal_price: subtotal.toFixed(2),
      current_total_discounts: discount.toFixed(2),
      current_total_price: total.toFixed(2),
      current_total_tax: tax.toFixed(2),
      total_outstanding:
        finStatus === "paid" || finStatus === "refunded" ? "0.00" : (total * 0.3).toFixed(2),
      total_tax: tax.toFixed(2),
      total_price: total.toFixed(2),
      total_discounts: discount.toFixed(2),
      subtotal_price: subtotal.toFixed(2),
      total_weight: lineItems.reduce((s, li) => s + li.grams, 0),
      tags: pick(["vip", "wholesale", "new", "repeat", ""]),
      note: rnd() > 0.7 ? "Please deliver before 5pm" : null,
      source_name: pick(SOURCES),
      payment_gateway_names: [pick(GATEWAYS)],
      discount_codes: rnd() > 0.7 ? [{ code: pick(DISCOUNTS), amount: "500.00", type: "fixed_amount" }] : [],
      note_attributes: [
        { name: "City", value: city },
        { name: "Area", value: pick(["North", "South", "East", "West"]) },
        { name: "Zone", value: pick(["Zone A", "Zone B", "Zone C"]) },
      ],
      customer: {
        id: 3000 + i,
        first_name: pick(["Ahmed", "Sara", "Bilal", "Ayesha", "Usman", "Fatima", "Hamza", "Zainab"]),
        last_name: pick(["Khan", "Ali", "Raza", "Sheikh", "Malik", "Hussain"]),
        email: `customer${i}@example.com`,
        phone: `+92 3${Math.floor(rnd() * 90) + 10}${Math.floor(rnd() * 9000000) + 1000000}`,
        created_at: createdAt,
        updated_at: createdAt,
        verified_email: rnd() > 0.3,
        state: "enabled",
        default_address: null,
      },
      billing_address: {
        first_name: "Billing",
        last_name: "Name",
        company: null,
        address1: `${Math.floor(rnd() * 500)} Main St`,
        address2: null,
        city,
        province: "Sindh",
        country: "Pakistan",
        zip: `${Math.floor(rnd() * 90000) + 10000}`,
        phone: `+92 3${Math.floor(rnd() * 90) + 10}${Math.floor(rnd() * 9000000) + 1000000}`,
        name: "Billing Name",
        province_code: "SD",
        country_code: "PK",
      },
      shipping_address: {
        first_name: "Shipping",
        last_name: "Name",
        company: null,
        address1: `${Math.floor(rnd() * 500)} Side St`,
        address2: null,
        city,
        province: "Sindh",
        country: "Pakistan",
        zip: `${Math.floor(rnd() * 90000) + 10000}`,
        phone: `+92 3${Math.floor(rnd() * 90) + 10}${Math.floor(rnd() * 9000000) + 1000000}`,
        name: "Shipping Name",
        province_code: "SD",
        country_code: "PK",
      },
      line_items: lineItems,
      shipping_lines: shipping > 0 ? [{
        id: 7000 + i,
        title: "Standard Shipping",
        code: "STD",
        price: shipping.toFixed(2),
        discounted_price: shipping.toFixed(2),
      }] : [],
    });
  }
  return orders;
}

/* ============================================================
   STATUS BADGE
   ============================================================ */

const STATUS_BADGE_RENDERER = (params: { value: string }) => {
  const v = params.value;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${getStatusColor(v)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {capitalize(v || "—")}
    </span>
  );
};

/* ============================================================
   COLUMN DEFINITIONS
   ============================================================ */

const ALL_COLUMNS: (ColDef<OrderRow> & { key: string; defaultVisible: boolean })[] = [
  {
    key: "name",
    field: "name",
    headerName: "Order",
    pinned: "left",
    width: 110,
    defaultVisible: true,
    cellRenderer: (params: { value: string }) => (
      <span className="font-semibold text-violet-700">{params.value}</span>
    ),
  },
  {
    key: "created_at",
    field: "created_at",
    headerName: "Date",
    width: 150,
    defaultVisible: true,
    valueFormatter: (p) => formatDateTime(p.value),
  },
  {
    key: "customer_name",
    field: "customer_name",
    headerName: "Customer",
    width: 190,
    defaultVisible: true,
    cellRenderer: (params: { data: OrderRow }) => (
      <div className="flex flex-col justify-center leading-tight">
        <span className="text-[13px] font-medium text-slate-900 truncate">{params.data.customer_name}</span>
        <span className="text-[11px] text-slate-500 truncate">{params.data.customer_email}</span>
      </div>
    ),
  },
  { key: "customer_phone", field: "customer_phone", headerName: "Phone", width: 130, defaultVisible: true },
  { key: "city", field: "city", headerName: "City", width: 100, defaultVisible: true },
  {
    key: "products_summary",
    field: "products_summary",
    headerName: "Products",
    width: 190,
    defaultVisible: true,
    tooltipValueGetter: (p) => p.data?.products_titles ?? "",
  },
  {
    key: "total_quantity",
    field: "total_quantity",
    headerName: "Qty",
    width: 65,
    type: "numericColumn",
    defaultVisible: true,
  },
  {
    key: "current_total_price",
    field: "current_total_price",
    headerName: "Total",
    width: 110,
    defaultVisible: true,
    valueFormatter: (p) => formatMoney(p.value, p.data?.currency ?? "PKR"),
    type: "numericColumn",
  },
  { key: "payment_gateway", field: "payment_gateway", headerName: "Payment", width: 110, defaultVisible: true },
  {
    key: "financial_status",
    field: "financial_status",
    headerName: "Financial",
    width: 115,
    defaultVisible: true,
    cellRenderer: STATUS_BADGE_RENDERER,
  },
  {
    key: "fulfillment_status",
    field: "fulfillment_status",
    headerName: "Fulfillment",
    width: 120,
    defaultVisible: true,
    cellRenderer: STATUS_BADGE_RENDERER,
  },
  { key: "order_number", field: "order_number", headerName: "Order #", width: 90, defaultVisible: false },
  { key: "confirmation_number", field: "confirmation_number", headerName: "Confirmation", width: 120, defaultVisible: false },
  { key: "source_name", field: "source_name", headerName: "Source", width: 90, defaultVisible: false },
  { key: "tags", field: "tags", headerName: "Tags", width: 120, defaultVisible: false },
  { key: "note", field: "note", headerName: "Note", width: 160, defaultVisible: false },
  { key: "total_outstanding", field: "total_outstanding", headerName: "Outstanding", width: 110, defaultVisible: false },
  { key: "current_total_discounts", field: "current_total_discounts", headerName: "Discounts", width: 100, defaultVisible: false },
  { key: "current_total_tax", field: "current_total_tax", headerName: "Tax", width: 90, defaultVisible: false },
  { key: "total_shipping", field: "total_shipping", headerName: "Shipping", width: 100, defaultVisible: false },
  { key: "total_weight", field: "total_weight", headerName: "Weight (g)", width: 100, defaultVisible: false },
  { key: "buyer_accepts_marketing", field: "buyer_accepts_marketing", headerName: "Marketing", width: 100, defaultVisible: false },
  { key: "verified_email", field: "verified_email", headerName: "Verified", width: 90, defaultVisible: false },
  { key: "customer_id", field: "customer_id", headerName: "Customer ID", width: 110, defaultVisible: false },
  { key: "customer_created_at", field: "customer_created_at", headerName: "Profile Created", width: 140, defaultVisible: false, valueFormatter: (p) => formatDateTime(p.value) },
  { key: "billing_city", field: "billing_city", headerName: "Billing City", width: 110, defaultVisible: false },
  { key: "shipping_city", field: "shipping_city", headerName: "Shipping City", width: 110, defaultVisible: false },
  { key: "country", field: "country", headerName: "Country", width: 100, defaultVisible: false },
  { key: "province", field: "province", headerName: "Province", width: 100, defaultVisible: false },
  { key: "zip", field: "zip", headerName: "Zip", width: 80, defaultVisible: false },
  { key: "first_sku", field: "first_sku", headerName: "SKU", width: 100, defaultVisible: false },
  { key: "first_vendor", field: "first_vendor", headerName: "Vendor", width: 100, defaultVisible: false },
  { key: "first_variant", field: "first_variant", headerName: "Variant", width: 100, defaultVisible: false },
  { key: "discount_codes", field: "discount_codes", headerName: "Discount Codes", width: 120, defaultVisible: false },
  { key: "note_area", field: "note_area", headerName: "Area", width: 80, defaultVisible: false },
  { key: "note_zone", field: "note_zone", headerName: "Zone", width: 80, defaultVisible: false },
];

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

export default function OrdersPage() {
  const allOrders = useMemo(() => makeDummyOrders(50), []);
  const rowData = useMemo(() => allOrders.map(buildOrderRow), [allOrders]);

  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<ShopifyOrder | null>(null);
  const [focusSection, setFocusSection] = useState<string | null>(null);
  const [showColumns, setShowColumns] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const gridApiRef = useRef<GridApi<OrderRow> | null>(null);
  const [actionMenuOrder, setActionMenuOrder] = useState<OrderRow | null>(null);

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") {
      return Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.defaultVisible]));
    }
    try {
      const stored = localStorage.getItem("shopify-orders-cols");
      if (stored) return JSON.parse(stored);
    } catch {}
    return Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.defaultVisible]));
  });

  useEffect(() => {
    try {
      localStorage.setItem("shopify-orders-cols", JSON.stringify(visibleCols));
    } catch {}
  }, [visibleCols]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 150);
    return () => clearTimeout(t);
  }, [search]);

  /* ---------- Filtering ---------- */
  const filtered = useMemo(() => {
    let from: Date | null = null;
    let to: Date | null = null;
    if (filters.datePreset === "custom") {
      from = filters.customFrom ? new Date(filters.customFrom) : null;
      to = filters.customTo ? new Date(filters.customTo + "T23:59:59") : null;
    }

    const q = debouncedSearch.toLowerCase().trim();

    return rowData.filter((r) => {
      const o = r._order;
      if (from || to) {
        const d = new Date(o.created_at);
        if (from && d < from) return false;
        if (to && d > to) return false;
      }
      if (q) {
        const hay = [
          o.name,
          r.customer_name,
          o.email,
          r.customer_phone,
          r.city,
          r.products_titles,
          r.first_sku,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!multiMatch(o.financial_status, filters.financialStatus)) return false;
      if (!multiMatch(o.fulfillment_status ?? "unfulfilled", filters.fulfillmentStatus)) return false;
      if (filters.paymentGateway.length && !o.payment_gateway_names.some((g) => filters.paymentGateway.includes(g))) return false;
      if (!multiMatch(o.source_name, filters.sourceName)) return false;
      if (!multiMatch(o.customer.state, filters.customerState)) return false;
      if (filters.billingCountry.length && !filters.billingCountry.includes(o.billing_address?.country ?? "")) return false;
      if (filters.shippingCountry.length && !filters.shippingCountry.includes(o.shipping_address?.country ?? "")) return false;
      if (filters.city.length && !filters.city.includes(r.city)) return false;
      if (filters.vendor.length && !o.line_items.some((li) => filters.vendor.includes(li.vendor ?? ""))) return false;
      if (filters.productTitle.length && !o.line_items.some((li) => filters.productTitle.includes(li.title))) return false;
      if (filters.tags.length && !o.tags.split(",").map((t) => t.trim()).some((t) => filters.tags.includes(t))) return false;
      if (filters.discountCode.length && !o.discount_codes.some((d) => filters.discountCode.includes(d.code))) return false;
      if (!multiMatch(o.currency, filters.currency)) return false;
      if (filters.buyerAcceptsMarketing.length) {
        if (!filters.buyerAcceptsMarketing.includes(r.buyer_accepts_marketing)) return false;
      }
      if (filters.verifiedEmail.length && !filters.verifiedEmail.includes(r.verified_email)) return false;
      if (!matchesRange(parseFloat(o.current_total_price), filters.priceRange)) return false;
      if (!matchesRange(parseFloat(o.total_outstanding), filters.outstandingRange)) return false;
      if (!matchesRange(parseFloat(o.current_total_discounts), filters.discountRange)) return false;
      if (!matchesRange(r.total_quantity, filters.quantityRange)) return false;
      return true;
    });
  }, [rowData, filters, debouncedSearch]);

  /* ---------- Stats ---------- */
  const stats = useMemo(() => {
    const total = filtered.length;
    const revenue = filtered.reduce(
      (s, r) => s + parseFloat(r.current_total_price || "0"),
      0
    );
    const unfulfilled = filtered.filter(
      (r) => r.fulfillment_status === "unfulfilled"
    ).length;
    const pending = filtered.filter(
      (r) => r.financial_status === "pending" || r.financial_status === "partially_paid"
    ).length;
    return { total, revenue, unfulfilled, pending };
  }, [filtered]);

  /* ---------- Column defs (incl. Action column) ---------- */
  const columnDefs = useMemo<ColDef<OrderRow>[]>(() => {
    const base = ALL_COLUMNS.filter((c) => visibleCols[c.key]).map(
      ({ key: _k, defaultVisible: _dv, ...rest }) => rest
    );
    const actionCol: ColDef<OrderRow> = {
      headerName: "",
      colId: "actions",
      width: 52,
      pinned: "right",
      sortable: false,
      filter: false,
      resizable: false,
      suppressHeaderMenuButton: true,
      cellRenderer: (params: ICellRendererParams<OrderRow>) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (params.data) setActionMenuOrder(params.data);
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-violet-50 hover:text-violet-600 transition-colors"
          aria-label="Row actions"
        >
          <MoreVertical size={15} />
        </button>
      ),
    };
    return [...base, actionCol];
  }, [visibleCols]);

  /* ---------- Grid events ---------- */
  const onGridReady = useCallback((params: GridReadyEvent<OrderRow>) => {
    gridApiRef.current = params.api;
    params.api.sizeColumnsToFit();
  }, []);

  const onRowDoubleClicked = useCallback((e: RowDoubleClickedEvent<OrderRow>) => {
    if (e.data) {
      setFocusSection(null);
      setSelectedOrder(e.data._order);
    }
  }, []);

  const closeDrawer = useCallback(() => {
    setSelectedOrder(null);
    setFocusSection(null);
    setTimeout(() => {
      document.getElementById("orders-grid-container")?.focus();
    }, 0);
  }, []);

  const openWithSection = (order: ShopifyOrder, section: string) => {
    setFocusSection(section);
    setSelectedOrder(order);
    setActionMenuOrder(null);
  };

  /* ---------- Export ---------- */
  const exportCsv = useCallback(() => {
    const api = gridApiRef.current;
    if (!api) return;
    try {
      api.exportDataAsCsv({
        fileName: `orders-${new Date().toISOString().slice(0, 10)}.csv`,
        onlySelected: false,
      });
    } catch (err) {
      console.error("CSV export failed", err);
    }
  }, []);

  /* ---------- Active chips ---------- */
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.datePreset === "custom" && (filters.customFrom || filters.customTo)) {
      chips.push({
        key: "date",
        label: `Date: ${filters.customFrom || "…"} → ${filters.customTo || "…"}`,
        onRemove: () =>
          setFilters((f) => ({ ...f, datePreset: "allTime", customFrom: "", customTo: "" })),
      });
    }
    const multiLabels: [keyof Filters, string][] = [
      ["financialStatus", "Financial"],
      ["fulfillmentStatus", "Fulfillment"],
      ["paymentGateway", "Payment"],
      ["sourceName", "Source"],
      ["customerState", "Customer"],
      ["city", "City"],
      ["vendor", "Vendor"],
      ["productTitle", "Product"],
      ["tags", "Tag"],
      ["discountCode", "Discount"],
      ["currency", "Currency"],
      ["buyerAcceptsMarketing", "Marketing"],
      ["verifiedEmail", "Verified"],
    ];
    for (const [key, label] of multiLabels) {
      const arr = filters[key] as string[];
      if (Array.isArray(arr) && arr.length > 0) {
        chips.push({
          key: String(key),
          label: `${label}: ${arr.join(", ")}`,
          onRemove: () => setFilters((f) => ({ ...f, [key]: [] })),
        });
      }
    }
    const ranges: [keyof Filters, string][] = [
      ["priceRange", "Total"],
      ["outstandingRange", "Outstanding"],
      ["discountRange", "Discount"],
      ["quantityRange", "Qty"],
    ];
    for (const [key, label] of ranges) {
      const r = filters[key] as NumericRange;
      if (r.min || r.max) {
        chips.push({
          key: String(key),
          label: `${label}: ${r.min || "…"}–${r.max || "…"}`,
          onRemove: () => setFilters((f) => ({ ...f, [key]: { min: "", max: "" } })),
        });
      }
    }
    return chips;
  }, [filters]);

  const clearAll = useCallback(() => {
    setFilters(emptyFilters);
    setSearch("");
  }, []);

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100/50 text-slate-900 flex flex-col">
      {/* Top bar */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="px-6 py-3.5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/25">
              <Sparkles size={17} />
            </div>
            <div>
              <h1 className="text-[15px] font-semibold tracking-tight text-slate-900 whitespace-nowrap">
                Orders
              </h1>
              <p className="text-[11px] text-slate-500 leading-none mt-0.5">
                {filtered.length.toLocaleString()} of {rowData.length.toLocaleString()} orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders…"
                className="h-9 w-64 rounded-lg border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-[13px] outline-none transition-all focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setShowColumns((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                <Columns3 size={14} />
                Columns
                <ChevronDown size={12} className="text-slate-400" />
              </button>
              {showColumns && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowColumns(false)} />
                  <div className="absolute right-0 z-50 mt-1.5 max-h-[420px] w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5">
                    <div className="px-2 py-1.5 mb-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Toggle columns
                      </p>
                    </div>
                    {ALL_COLUMNS.map((col) => (
                      <label
                        key={col.key}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={visibleCols[col.key]}
                          onChange={() =>
                            setVisibleCols((v) => ({ ...v, [col.key]: !v[col.key] }))
                          }
                          className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                        />
                        <span className="text-[13px] text-slate-700">
                          {col.headerName ?? col.key}
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setShowFilters((v) => !v)}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] transition-all ${
                showFilters
                  ? "border-violet-300 bg-violet-50 text-violet-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <SlidersHorizontal size={14} />
              Filters
            </button>

            <button
              onClick={exportCsv}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 px-3.5 text-[13px] font-medium text-white shadow-sm shadow-violet-500/25 hover:shadow-md hover:shadow-violet-500/30 transition-all"
            >
              <Download size={14} />
              Export
            </button>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="px-6 pt-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total Orders"
            value={stats.total.toLocaleString()}
            icon={<LayoutList size={16} />}
            accent="violet"
          />
          <StatCard
            label="Revenue"
            value={formatMoney(stats.revenue, "PKR")}
            icon={<TrendingUp size={16} />}
            accent="emerald"
          />
          <StatCard
            label="Unfulfilled"
            value={stats.unfulfilled.toLocaleString()}
            icon={<Clock size={16} />}
            accent="amber"
          />
          <StatCard
            label="Payment Pending"
            value={stats.pending.toLocaleString()}
            icon={<AlertCircle size={16} />}
            accent="rose"
          />
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-6 pt-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/50 px-2 py-1">
                <Calendar size={13} className="text-slate-400" />
                <input
                  type="date"
                  value={filters.customFrom}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, datePreset: "custom", customFrom: e.target.value }))
                  }
                  className="h-6 rounded bg-transparent px-1 text-[11px] text-slate-700 outline-none"
                />
                <span className="text-[10px] text-slate-400">→</span>
                <input
                  type="date"
                  value={filters.customTo}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, datePreset: "custom", customTo: e.target.value }))
                  }
                  className="h-6 rounded bg-transparent px-1 text-[11px] text-slate-700 outline-none"
                />
              </div>

              <MultiSelect label="Financial" options={FIN_STATUS} value={filters.financialStatus} onChange={(v) => setFilters((f) => ({ ...f, financialStatus: v }))} />
              <MultiSelect label="Fulfillment" options={["fulfilled", "unfulfilled", "partial", "restocked"]} value={filters.fulfillmentStatus} onChange={(v) => setFilters((f) => ({ ...f, fulfillmentStatus: v }))} />
              <MultiSelect label="Payment" options={GATEWAYS} value={filters.paymentGateway} onChange={(v) => setFilters((f) => ({ ...f, paymentGateway: v }))} />
              <MultiSelect label="Source" options={SOURCES} value={filters.sourceName} onChange={(v) => setFilters((f) => ({ ...f, sourceName: v }))} />
              <MultiSelect label="City" options={CITIES} value={filters.city} onChange={(v) => setFilters((f) => ({ ...f, city: v }))} searchable />
              <MultiSelect label="Vendor" options={VENDORS} value={filters.vendor} onChange={(v) => setFilters((f) => ({ ...f, vendor: v }))} searchable />
              <MultiSelect label="Tags" options={["vip", "wholesale", "new", "repeat"]} value={filters.tags} onChange={(v) => setFilters((f) => ({ ...f, tags: v }))} />

              <RangeFilter label="Total" value={filters.priceRange} onChange={(v) => setFilters((f) => ({ ...f, priceRange: v }))} />
              <RangeFilter label="Qty" value={filters.quantityRange} onChange={(v) => setFilters((f) => ({ ...f, quantityRange: v }))} />

              {activeChips.length > 0 && (
                <button
                  onClick={clearAll}
                  className="ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <RotateCcw size={11} />
                  Clear all
                </button>
              )}
            </div>

            {activeChips.length > 0 && (
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap border-t border-slate-100 pt-2.5">
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-gradient-to-r from-violet-50 to-fuchsia-50 px-2.5 py-1 text-[11px] font-medium text-violet-700"
                  >
                    {chip.label}
                    <button onClick={chip.onRemove} className="text-violet-400 hover:text-violet-700 transition-colors">
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="flex-1 px-6 py-4">
        <div
          id="orders-grid-container"
          tabIndex={-1}
          className="ag-theme-quartz h-[calc(100vh-340px)] min-h-[420px] w-full rounded-xl border border-slate-200 bg-white overflow-hidden outline-none shadow-sm"
        >
          <style>{`
            .ag-theme-quartz {
              --ag-font-size: 13px;
              --ag-header-height: 44px;
              --ag-row-height: 56px;
              --ag-header-background-color: #f8fafc;
              --ag-header-foreground-color: #64748b;
              --ag-header-font-size: 11px;
              --ag-header-font-weight: 600;
              --ag-border-color: #e2e8f0;
              --ag-row-border-color: #f1f5f9;
              --ag-row-hover-color: #faf5ff;
              --ag-selected-row-background-color: #f3e8ff;
              --ag-range-selection-border-color: #8b5cf6;
              --ag-checkbox-checked-color: #8b5cf6;
              --ag-input-focus-border-color: #8b5cf6;
              --ag-font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .ag-theme-quartz .ag-header-cell-text {
              text-transform: uppercase;
              font-size: 11px;
              font-weight: 600;
              letter-spacing: 0.05em;
              color: #64748b;
            }
            .ag-theme-quartz .ag-cell {
              display: flex;
              align-items: center;
              font-size: 13px;
              color: #0f172a;
            }
            .ag-theme-quartz .ag-row { cursor: pointer; }
            .ag-theme-quartz .ag-row-selected { background-color: #f3e8ff !important; }
            .ag-theme-quartz .ag-row:hover { background-color: #faf5ff; }
            .ag-theme-quartz .ag-header { border-bottom: 1px solid #e2e8f0; }
          `}</style>
          <AgGridReact<OrderRow>
            rowData={filtered}
            columnDefs={columnDefs}
            defaultColDef={{
              sortable: true,
              resizable: true,
              filter: true,
              suppressHeaderMenuButton: false,
            }}
            pagination={true}
            paginationPageSize={25}
            paginationPageSizeSelector={[15, 25, 50, 100]}
            rowSelection="multiple"
            suppressRowClickSelection={false}
            onGridReady={onGridReady}
            onRowDoubleClicked={onRowDoubleClicked}
            suppressCellFocus={false}
            animateRows={false}
            tooltipShowDelay={300}
            rowHeight={56}
            headerHeight={44}
            noRowsOverlayComponent={() => (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox size={26} />
                </div>
                <p className="text-[14px] font-semibold text-slate-700">No orders match your filters</p>
                <p className="mt-1 text-[12px] text-slate-400">Try adjusting your date range or clearing filters.</p>
              </div>
            )}
          />
        </div>
      </div>

      {/* Row Actions Menu */}
      <ActionMenu
        order={actionMenuOrder}
        onClose={() => setActionMenuOrder(null)}
        onPick={(section) => {
          if (actionMenuOrder) openWithSection(actionMenuOrder._order, section);
        }}
      />

      {/* Drawer */}
      <OrderDrawer
        order={selectedOrder}
        focusSection={focusSection}
        onClose={closeDrawer}
      />
    </div>
  );
}

/* ============================================================
   STAT CARD
   ============================================================ */

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: "violet" | "emerald" | "amber" | "rose";
}) {
  const accents = {
    violet: "from-violet-500 to-fuchsia-500 shadow-violet-500/25",
    emerald: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
    amber: "from-amber-500 to-orange-500 shadow-amber-500/25",
    rose: "from-rose-500 to-pink-500 shadow-rose-500/25",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1.5 text-[18px] font-semibold tracking-tight text-slate-900 truncate">
            {value}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-lg ${accents[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MULTI SELECT
   ============================================================ */

function MultiSelect({
  label,
  options,
  value,
  onChange,
  searchable,
}: {
  label: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filteredOpts = searchable && query
    ? options.filter((o) => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-all ${
          value.length > 0
            ? "border-violet-300 bg-violet-50 text-violet-700"
            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300"
        }`}
      >
        {label}
        {value.length > 0 && (
          <span className="rounded-full bg-violet-600 px-1.5 py-0.5 text-[10px] text-white leading-none">
            {value.length}
          </span>
        )}
        <ChevronDown size={11} className="text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/5">
          {searchable && (
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="mb-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[12px] outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
          )}
          <div className="max-h-52 overflow-y-auto">
            {filteredOpts.map((opt) => {
              const checked = value.includes(opt);
              return (
                <label
                  key={opt}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      onChange(
                        checked ? value.filter((v) => v !== opt) : [...value, opt]
                      );
                    }}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  {opt}
                </label>
              );
            })}
          </div>
          {value.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="mt-1 w-full rounded-lg px-2 py-1.5 text-[11px] text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   RANGE FILTER
   ============================================================ */

function RangeFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: NumericRange;
  onChange: (v: NumericRange) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1">
      <span className="text-[11px] text-slate-500 font-medium">{label}:</span>
      <input
        type="number"
        placeholder="Min"
        value={value.min}
        onChange={(e) => onChange({ ...value, min: e.target.value })}
        className="h-6 w-14 rounded bg-transparent px-1 text-[11px] outline-none focus:bg-slate-50"
      />
      <span className="text-[10px] text-slate-300">–</span>
      <input
        type="number"
        placeholder="Max"
        value={value.max}
        onChange={(e) => onChange({ ...value, max: e.target.value })}
        className="h-6 w-14 rounded bg-transparent px-1 text-[11px] outline-none focus:bg-slate-50"
      />
    </div>
  );
}

/* ============================================================
   ACTION MENU (three-dots)
   ============================================================ */

const ACTION_OPTIONS: { key: string; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: "overview", label: "Overview", icon: <LayoutList size={15} />, desc: "Full order summary" },
  { key: "payment", label: "Payment", icon: <CreditCard size={15} />, desc: "Financial & gateway info" },
  { key: "customer", label: "Customer", icon: <User size={15} />, desc: "Customer contact details" },
  { key: "items", label: "Items", icon: <Package size={15} />, desc: "Line items breakdown" },
  { key: "shipping", label: "Shipping", icon: <Truck size={15} />, desc: "Shipping address & lines" },
  { key: "billing", label: "Billing", icon: <Receipt size={15} />, desc: "Billing address" },
  { key: "raw", label: "Raw Data", icon: <FileJson size={15} />, desc: "Full JSON payload" },
];

function ActionMenu({
  order,
  onClose,
  onPick,
}: {
  order: OrderRow | null;
  onClose: () => void;
  onPick: (section: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!order) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", esc);
    };
  }, [order, onClose]);

  if (!order) return null;

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-slate-900/20 backdrop-blur-[1px]" onClick={onClose} />
      <div
        ref={ref}
        className="fixed z-[61] w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10"
        style={{
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          animation: "popIn 180ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <style>{`
          @keyframes popIn {
            from { opacity: 0; transform: translate(-50%, -48%) scale(0.96); }
            to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
          }
        `}</style>
        <div className="border-b border-slate-100 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            View order details
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-slate-900">{order.name}</p>
        </div>
        <div className="p-1.5">
          {ACTION_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => onPick(opt.key)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-violet-50 group"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-violet-100 group-hover:text-violet-600 transition-colors">
                {opt.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-medium text-slate-900">
                  {opt.label}
                </span>
                <span className="block text-[11px] text-slate-500">
                  {opt.desc}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ============================================================
   ORDER DRAWER
   ============================================================ */

type SectionKey =
  | "overview"
  | "payment"
  | "customer"
  | "items"
  | "shipping"
  | "billing"
  | "raw";

const SECTION_TO_ANCHOR: Record<SectionKey, string> = {
  overview: "section-overview",
  payment: "section-payment",
  customer: "section-customer",
  items: "section-items",
  shipping: "section-shipping",
  billing: "section-billing",
  raw: "section-raw",
};

const DRAWER_TABS: { key: SectionKey; label: string; icon: React.ReactNode }[] = [
  { key: "overview", label: "Overview", icon: <LayoutList size={13} /> },
  { key: "payment", label: "Payment", icon: <CreditCard size={13} /> },
  { key: "customer", label: "Customer", icon: <User size={13} /> },
  { key: "items", label: "Items", icon: <Package size={13} /> },
  { key: "shipping", label: "Shipping", icon: <Truck size={13} /> },
  { key: "billing", label: "Billing", icon: <Receipt size={13} /> },
  { key: "raw", label: "Raw", icon: <FileJson size={13} /> },
];

function OrderDrawer({
  order,
  focusSection,
  onClose,
}: {
  order: ShopifyOrder | null;
  focusSection: string | null;
  onClose: () => void;
}) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!order) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    setTimeout(() => closeButtonRef.current?.focus(), 100);
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [order, onClose]);

  useEffect(() => {
    if (!order || !focusSection) return;
    const anchor = SECTION_TO_ANCHOR[focusSection as SectionKey];
    if (!anchor) return;
    const t = setTimeout(() => {
      const el = document.getElementById(anchor);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (el) {
        el.classList.add("ring-2", "ring-violet-300", "ring-offset-2", "rounded-2xl");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-violet-300", "ring-offset-2", "rounded-2xl");
        }, 1400);
      }
    }, 120);
    return () => clearTimeout(t);
  }, [order, focusSection]);

  if (!order) return null;

  const totalPaid =
    parseFloat(order.current_total_price) - parseFloat(order.total_outstanding);

  const scrollTo = (section: SectionKey) => {
    const anchor = SECTION_TO_ANCHOR[section];
    const el = document.getElementById(anchor);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (el) {
      el.classList.add("ring-2", "ring-violet-300", "ring-offset-2", "rounded-2xl");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-violet-300", "ring-offset-2", "rounded-2xl");
      }, 1400);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        ref={drawerRef}
        className="fixed right-0 top-0 z-50 flex h-full w-full flex-col bg-white shadow-2xl sm:w-[760px]"
        style={{ animation: "slideIn 280ms cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        <style>{`
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}</style>

        {/* Header */}
        <div className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  {order.name}
                </h2>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${getStatusColor(order.financial_status)}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                  {capitalize(order.financial_status)}
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${getStatusColor(order.fulfillment_status ?? "unfulfilled")}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                  {capitalize(order.fulfillment_status ?? "unfulfilled")}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-slate-500">
                Order ID: {order.id} · {formatDateTime(order.created_at)}
              </p>
            </div>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              aria-label="Close drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Tabs */}
          <div className="mt-3 flex items-center gap-1 overflow-x-auto -mx-1 px-1">
            {DRAWER_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => scrollTo(tab.key)}
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium text-slate-500 hover:bg-violet-50 hover:text-violet-700 transition-colors"
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body — all sections stacked */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-slate-50/40">
          <div id={SECTION_TO_ANCHOR.overview}>
            <OverviewSection order={order} />
          </div>
          <div id={SECTION_TO_ANCHOR.payment}>
            <PaymentSection order={order} totalPaid={totalPaid} />
          </div>
          <div id={SECTION_TO_ANCHOR.customer}>
            <CustomerSection order={order} />
          </div>
          <div id={SECTION_TO_ANCHOR.items}>
            <ItemsSection order={order} />
          </div>
          <div id={SECTION_TO_ANCHOR.shipping}>
            <ShippingSection order={order} />
          </div>
          <div id={SECTION_TO_ANCHOR.billing}>
            <BillingSection order={order} />
          </div>
          <div id={SECTION_TO_ANCHOR.raw}>
            <RawSection order={order} />
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   SECTION PRIMITIVES
   ============================================================ */

function SectionCard({
  title,
  children,
  icon,
}: {
  title: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-4 py-2.5">
        {icon && (
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100 text-violet-600">
            {icon}
          </span>
        )}
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </h3>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100 last:border-0">
      <span className="text-[12px] text-slate-500 shrink-0">{label}</span>
      <span className="text-[12.5px] font-medium text-slate-900 text-right max-w-[62%] break-words">
        {value ?? "—"}
      </span>
    </div>
  );
}

/* ============================================================
   OVERVIEW SECTION
   ============================================================ */

function OverviewSection({ order }: { order: ShopifyOrder }) {
  return (
    <SectionCard title="Overview" icon={<LayoutList size={13} />}>
      <div className="grid grid-cols-1 gap-x-6 gap-y-0 sm:grid-cols-2">
        <div>
          <InfoRow label="Subtotal" value={formatMoney(order.current_subtotal_price, order.currency)} />
          <InfoRow label="Shipping" value={formatMoney(order.shipping_lines?.[0]?.discounted_price ?? "0", order.currency)} />
          <InfoRow label="Discount" value={formatMoney(order.current_total_discounts, order.currency)} />
          <InfoRow label="Tax" value={formatMoney(order.current_total_tax, order.currency)} />
          <InfoRow label="Total" value={<span className="font-semibold text-violet-700">{formatMoney(order.current_total_price, order.currency)}</span>} />
          <InfoRow label="Outstanding" value={formatMoney(order.total_outstanding, order.currency)} />
          <InfoRow label="Currency" value={order.currency} />
          <InfoRow label="Presentment" value={order.presentment_currency} />
        </div>
        <div>
          <InfoRow label="Source" value={capitalize(order.source_name)} />
          <InfoRow label="Order #" value={order.order_number} />
          <InfoRow label="Confirmation #" value={order.confirmation_number ?? "—"} />
          <InfoRow label="Processed" value={formatDateTime(order.processed_at)} />
          <InfoRow label="Created" value={formatDateTime(order.created_at)} />
          <InfoRow label="Updated" value={formatDateTime(order.updated_at)} />
          <InfoRow label="Total Weight" value={`${order.total_weight}g`} />
          <InfoRow label="Tags" value={order.tags || "—"} />
        </div>
      </div>
      <div className="mt-3 border-t border-slate-100 pt-3">
        <InfoRow label="Note" value={order.note ?? "—"} />
        <InfoRow label="City (attr)" value={getNoteAttr(order, "City") || "—"} />
        <InfoRow label="Area (attr)" value={getNoteAttr(order, "Area") || "—"} />
        <InfoRow label="Zone (attr)" value={getNoteAttr(order, "Zone") || "—"} />
        <InfoRow
          label="Discount Codes"
          value={order.discount_codes.map((d) => d.code).join(", ") || "—"}
        />
      </div>
    </SectionCard>
  );
}

/* ============================================================
   PAYMENT SECTION
   ============================================================ */

function PaymentSection({ order, totalPaid }: { order: ShopifyOrder; totalPaid: number }) {
  return (
    <SectionCard title="Payment" icon={<CreditCard size={13} />}>
      <InfoRow label="Financial Status" value={capitalize(order.financial_status)} />
      <InfoRow label="Gateway(s)" value={order.payment_gateway_names.join(", ") || "—"} />
      <InfoRow label="Currency" value={order.currency} />
      <InfoRow label="Total Paid" value={formatMoney(totalPaid, order.currency)} />
      <InfoRow label="Total Outstanding" value={formatMoney(order.total_outstanding, order.currency)} />
    </SectionCard>
  );
}

/* ============================================================
   CUSTOMER SECTION
   ============================================================ */

function CustomerSection({ order }: { order: ShopifyOrder }) {
  const c = order.customer;
  return (
    <SectionCard title="Customer" icon={<User size={13} />}>
      <InfoRow label="Full Name" value={`${c.first_name} ${c.last_name}`} />
      <InfoRow label="Email" value={c.email} />
      <InfoRow label="Phone" value={c.phone ?? "—"} />
      <InfoRow label="Customer ID" value={c.id} />
      <InfoRow label="Profile Created" value={formatDateTime(c.created_at)} />
      <InfoRow
        label="Verified Email"
        value={
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${c.verified_email ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
            {c.verified_email ? "Yes" : "No"}
          </span>
        }
      />
      <InfoRow label="State" value={capitalize(c.state)} />
    </SectionCard>
  );
}

/* ============================================================
   ITEMS SECTION
   ============================================================ */

function ItemsSection({ order }: { order: ShopifyOrder }) {
  return (
    <SectionCard title={`Items · ${order.line_items.length}`} icon={<Package size={13} />}>
      <div className="space-y-2.5">
        {order.line_items.map((li) => (
          <div key={li.id} className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50/80 to-white p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-slate-900">{li.title}</p>
                <p className="text-[11px] text-slate-500">{li.variant_title ?? "Default"}</p>
              </div>
              <span className="text-[13px] font-semibold text-violet-700 whitespace-nowrap">
                {formatMoney(li.price, order.currency)}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0 border-t border-slate-200 pt-2 sm:grid-cols-3">
              <InfoRow label="SKU" value={li.sku ?? "—"} />
              <InfoRow label="Vendor" value={li.vendor ?? "—"} />
              <InfoRow label="Qty" value={li.quantity} />
              <InfoRow label="Fulfillable" value={li.fulfillable_quantity} />
              <InfoRow label="Discount" value={formatMoney(li.total_discount, order.currency)} />
              <InfoRow label="Status" value={capitalize(li.fulfillment_status ?? "unfulfilled")} />
              <InfoRow label="Weight" value={`${li.grams}g`} />
              <InfoRow label="Product ID" value={li.product_id} />
              <InfoRow label="Variant ID" value={li.variant_id} />
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ============================================================
   SHIPPING SECTION
   ============================================================ */

function ShippingSection({ order }: { order: ShopifyOrder }) {
  return (
    <SectionCard title="Shipping" icon={<Truck size={13} />}>
      {order.shipping_address ? (
        <>
          <InfoRow label="Name" value={order.shipping_address.name ?? `${order.shipping_address.first_name ?? ""} ${order.shipping_address.last_name ?? ""}`} />
          <InfoRow label="Address 1" value={order.shipping_address.address1 ?? "—"} />
          <InfoRow label="Address 2" value={order.shipping_address.address2 ?? "—"} />
          <InfoRow label="City" value={order.shipping_address.city ?? "—"} />
          <InfoRow label="Province" value={order.shipping_address.province ?? "—"} />
          <InfoRow label="Country" value={order.shipping_address.country ?? "—"} />
          <InfoRow label="Zip" value={order.shipping_address.zip ?? "—"} />
          <InfoRow label="Phone" value={order.shipping_address.phone ?? "—"} />
        </>
      ) : (
        <p className="text-[12px] text-slate-400">No shipping address on file.</p>
      )}

      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Shipping Lines
        </p>
        {order.shipping_lines.length > 0 ? (
          order.shipping_lines.map((sl) => (
            <div key={sl.id} className="mb-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
              <InfoRow label="Method" value={sl.title} />
              <InfoRow label="Code" value={sl.code} />
              <InfoRow label="Price" value={formatMoney(sl.price, order.currency)} />
              <InfoRow label="Discounted" value={formatMoney(sl.discounted_price, order.currency)} />
            </div>
          ))
        ) : (
          <p className="text-[12px] text-slate-400">No shipping lines.</p>
        )}
      </div>
    </SectionCard>
  );
}

/* ============================================================
   BILLING SECTION
   ============================================================ */

function BillingSection({ order }: { order: ShopifyOrder }) {
  return (
    <SectionCard title="Billing" icon={<Receipt size={13} />}>
      {order.billing_address ? (
        <>
          <InfoRow label="Name" value={order.billing_address.name ?? `${order.billing_address.first_name ?? ""} ${order.billing_address.last_name ?? ""}`} />
          <InfoRow label="Company" value={order.billing_address.company ?? "—"} />
          <InfoRow label="Address 1" value={order.billing_address.address1 ?? "—"} />
          <InfoRow label="Address 2" value={order.billing_address.address2 ?? "—"} />
          <InfoRow label="City" value={order.billing_address.city ?? "—"} />
          <InfoRow label="Province" value={order.billing_address.province ?? "—"} />
          <InfoRow label="Country" value={order.billing_address.country ?? "—"} />
          <InfoRow label="Zip" value={order.billing_address.zip ?? "—"} />
          <InfoRow label="Phone" value={order.billing_address.phone ?? "—"} />
        </>
      ) : (
        <p className="text-[12px] text-slate-400">No billing address on file.</p>
      )}
    </SectionCard>
  );
}

/* ============================================================
   RAW SECTION
   ============================================================ */

function RawSection({ order }: { order: ShopifyOrder }) {
  const [collapsed, setCollapsed] = useState(true);
  const [copied, setCopied] = useState(false);

  const safeOrder = useMemo(() => {
    const excluded = new Set([
      "browser_ip",
      "cart_token",
      "checkout_token",
      "order_status_url",
      "token",
      "client_details",
      "device_id",
      "merchant_business_entity_id",
    ]);
    const filterObj = (obj: Record<string, unknown>): Record<string, unknown> => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (excluded.has(k)) continue;
        if (v && typeof v === "object" && !Array.isArray(v)) {
          out[k] = filterObj(v as Record<string, unknown>);
        } else {
          out[k] = v;
        }
      }
      return out;
    };
    return filterObj(order as unknown as Record<string, unknown>);
  }, [order]);

  const json = useMemo(() => JSON.stringify(safeOrder, null, 2), [safeOrder]);

  const copy = () => {
    navigator.clipboard.writeText(json).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <SectionCard title="Raw Data" icon={<FileJson size={13} />}>
      <div className="mb-2.5 flex items-center justify-between">
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="text-[12px] font-medium text-slate-700 hover:text-violet-700 transition-colors"
        >
          {collapsed ? "Show JSON" : "Hide JSON"}
        </button>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {!collapsed && (
        <pre className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-700">
          {json}
        </pre>
      )}
    </SectionCard>
  );
}