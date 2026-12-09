import { axiosInstance } from "./axios-instance"
import type { Paginated, PaginationParams } from "./pagination"

/** One product shipment tied to a KOL performance entry, from GET /kol-product-shipments. */
export interface KolProductShipment {
  id: string
  brand: string
  creatorAccountName: string
  creatorPlatform: string
  sku: string | null
  productName: string | null
  qty: number | null
  productCost: number | null
  shipStatus: "booked" | "shipped"
  shipBy: "us" | "mycloud" | null
  trackingNo: string | null
  recipientName: string | null
  recipientPhone: string | null
  address: string | null
  briefLink: string | null
  /** YYYY-MM-DD */
  shippedAt: string | null
}

export interface ListKolProductShipmentsParams extends PaginationParams {
  brand?: string
  shipStatus?: "booked" | "shipped"
  accountName?: string
  startDate?: string
  endDate?: string
}

export async function fetchKolProductShipments(
  params: ListKolProductShipmentsParams = {}
): Promise<Paginated<KolProductShipment>> {
  const { data } = await axiosInstance.get<Paginated<KolProductShipment>>("/kol-product-shipments", { params })
  return data
}
