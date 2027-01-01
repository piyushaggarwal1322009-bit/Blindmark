import { NavLink, Outlet, Link } from 'react-router-dom';
import { ArrowUpRight, Compass, Heart, LockKeyhole, Scale, Shield, Users, WalletCards } from 'lucide-react';
import '../customer.css';

const customerNavigation = [
  { label: 'Discover', to: '/customer/discover', icon: Compass },
  { label: 'My Communities', to: '/customer/my-communities', icon: Users },
  { label: 'Contribute', to: '/customer/contribute', icon: WalletCards },
  { label: 'Compare', to: '/customer/compare', icon: Scale },
  { label: 'My Contributions', to: '/customer/contributions', icon: Heart },
  { label: 'Privacy', to: '/customer/privacy', icon: Shield },
];

export default function CustomerShell() {
  return (
    <div className="customer-app">
      <header className="customer-header">
        <Link className="customer-brand" to="/" aria-label="BlindMark home">
          <span className="customer-brand-mark" aria-hidden="true">b</span>
          <span>BlindMark<small>COMMUNITY INSIGHTS</small></span>
        </Link>
        <span className="customer-demo-label"><span />Synthetic demo</span>
        <Link className="operator-entry" to="/workspace">Operator console <ArrowUpRight size={14} /></Link>
      </header>
      <nav className="customer-nav" aria-label="Customer navigation">
        {customerNavigation.map(({ label, to, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `customer-nav-link${isActive ? ' active' : ''}`}>
            <Icon size={16} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="customer-main" id="customer-main">
        <Outlet />
        <footer className="customer-footer">
          <span><LockKeyhole size={13} /> Demo only. No real membership or contribution data is stored.</span>
          <Link to="/">About BlindMark</Link>
        </footer>
      </main>
    </div>
  );
}