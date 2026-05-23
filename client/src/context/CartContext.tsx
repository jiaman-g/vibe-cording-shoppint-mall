import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Product } from '@/api/products'
import { useAuth } from '@/context/AuthContext'

export type CartItem = {
  productId: string
  sku: string
  name: string
  price: number
  image: string
  category: string
  quantity: number
}

type CartContextValue = {
  items: CartItem[]
  totalQuantity: number
  subtotal: number
  addItem: (product: Product, quantity?: number) => void
  updateQuantity: (productId: string, quantity: number) => void
  removeItem: (productId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function getCartKey(userId?: string, email?: string) {
  return `cart:${userId || email || 'guest'}`
}

function readCart(key: string): CartItem[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CartItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const cartKey = getCartKey(user?._id, user?.email)
  const [items, setItems] = useState<CartItem[]>([])
  const [loadedKey, setLoadedKey] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      setItems([])
      setLoadedKey(null)
      return
    }

    setItems(readCart(cartKey))
    setLoadedKey(cartKey)
  }, [cartKey, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated || loadedKey !== cartKey) return
    localStorage.setItem(cartKey, JSON.stringify(items))
  }, [cartKey, isAuthenticated, items, loadedKey])

  const addItem = useCallback((product: Product, quantity = 1) => {
    const safeQuantity = Math.max(1, Math.floor(quantity))
    setItems((current) => {
      const found = current.find((item) => item.productId === product._id)
      if (found) {
        return current.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: item.quantity + safeQuantity }
            : item,
        )
      }

      return [
        ...current,
        {
          productId: product._id,
          sku: product.sku,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: safeQuantity,
        },
      ]
    })
  }, [])

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const safeQuantity = Math.max(1, quantity)
    setItems((current) =>
      current.map((item) =>
        item.productId === productId ? { ...item, quantity: safeQuantity } : item,
      ),
    )
  }, [])

  const removeItem = useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.productId !== productId))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  )
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  )

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [addItem, clearCart, items, removeItem, subtotal, totalQuantity, updateQuantity],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider')
  }
  return ctx
}
