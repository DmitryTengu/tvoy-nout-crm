import { useEffect, useState } from 'react'
import { Navigation } from './app/navigation'
import { Header } from './app/Header'
import { usePage } from './app/routes'
import { useTheme } from './app/theme'
import { allBranches, isBranchFilter, type BranchFilter } from './branches/branches'
import { Orders } from './orders/Orders'
import { createDemoSource } from './orders/demo/source'
import { usePreference } from './shared/preferences'
import './App.css'

const source = createDemoSource(Date.now())

export default function App() {
  const page = usePage()
  const theme = useTheme()
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = usePreference('collapsed', false, value => value === true)
  const [branch, setBranch] = usePreference<BranchFilter>('branch', allBranches,
    value => isBranchFilter(value) ? value : allBranches)
  useEffect(() => {
    document.title = page.label + ' · TVOY NOUT'
  }, [page])

  return (
    <div className={collapsed ? 'app compact' : 'app'}>
      <Navigation active={page.path} collapsed={collapsed} toggle={() => setCollapsed(!collapsed)}
        mobile={mobile} close={() => setMobile(false)} />
      <main>
        <Header title={page.label} branch={branch} select={setBranch} {...theme} openMenu={() => setMobile(true)} />
        {page.path === 'orders' || page.path === 'clients' ? <Orders key={page.path} root={page.path} source={source} branch={branch} setBranch={setBranch} /> :
          <section className="placeholder">
            <page.icon size={38} />
            <h2>Раздел в разработке</h2>
            <a href="#/orders">Вернуться к заказам</a>
          </section>}
      </main>
    </div>
  )
}
