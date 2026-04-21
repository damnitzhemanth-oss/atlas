'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'

function AutoRefresh({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  
  useEffect(() => {
    router.refresh()
  }, [pathname, router])
  
  return <>{children}</>
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AutoRefresh>
      {children}
    </AutoRefresh>
  )
}