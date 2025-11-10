'use client'

import { signOut, useSession } from 'next-auth/react'
import { LogOut, TrendingUp } from 'lucide-react'

export default function Navbar() {
  const { data: session } = useSession()

  return (
    <nav className="border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-8">
        <div className="flex h-14 sm:h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600">
              <TrendingUp className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
            </div>
            <div className="ml-2 sm:ml-3">
              <h1 className="text-base sm:text-xl font-bold text-gray-900">SpendFlow</h1>
              <p className="text-xs text-gray-500 hidden sm:block">CS:GO饰品交易</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{session?.user?.name}</p>
              <p className="text-xs text-gray-500">{session?.user?.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex items-center gap-1 sm:gap-2 rounded-lg bg-gray-100 px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-gray-700 transition hover:bg-gray-200 active:bg-gray-300 touch-manipulation"
            >
              <LogOut className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">登出</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

