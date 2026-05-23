import { Link, NavLink, Outlet } from 'react-router-dom'
import { IconPlus } from '@/components/admin/AdminIcons'
import '@/pages/admin/AdminProducts.css'

export default function AdminProductsShell() {
  return (
    <div className="admin-products-page">
      <header className="admin-products-top">
        <div className="admin-products-top-inner">
          <h1>상품 관리</h1>
          <Link to="/admin/products/new" className="admin-products-new-btn">
            <IconPlus />
            새 상품 등록
          </Link>
        </div>
      </header>

      <div className="admin-products-body">
        <nav className="admin-products-tabs" aria-label="상품 관리 메뉴">
          <NavLink
            to="/admin/products"
            end
            className={({ isActive }) =>
              `admin-products-tab${isActive ? ' admin-products-tab--active' : ''}`
            }
          >
            상품 목록
          </NavLink>
          <NavLink
            to="/admin/products/new"
            className={({ isActive }) =>
              `admin-products-tab${isActive ? ' admin-products-tab--active' : ''}`
            }
          >
            상품 등록
          </NavLink>
        </nav>

        <Outlet />
      </div>
    </div>
  )
}
