import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { Home, Calendar, MapPin, BookOpen, ShoppingBag, Search, Ellipsis, ChevronRight } from 'lucide-react';

const navItems = [
  { name: 'Feed', path: '/feed', icon: Home },
  { name: 'Schedule', path: '/schedule', icon: Calendar },
  { name: 'Events', path: '/events', icon: MapPin },
  { name: 'Notes', path: '/notes', icon: BookOpen },
  { name: 'Market', path: '/market', icon: ShoppingBag },
  { name: 'Lost & Found', path: '/lost-found', icon: Search },
];
const primaryItems = navItems.slice(0, 4);
const moreItems = navItems.slice(4);

function MoreSections({ active }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const menu = useRef(null);

  useEffect(() => {
    if (!open) return;
    const outside = ({ target }) => {
      if (!menu.current?.contains(target) && !toggle.current?.contains(target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 48rem)');
    const close = () => setOpen(false);
    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <>
      <button ref={toggle} type="button" className="mobile-tab" data-active={active}
        aria-expanded={open} aria-controls="more-sections" onClick={() => setOpen(value => !value)}>
        <span><Ellipsis size={22} aria-hidden="true" /></span>
        More
      </button>
      <div id="more-sections" ref={menu} hidden={!open}
        className="mobile-more rounded-2xl border border-(--line) bg-white p-2 shadow-xl">
        {moreItems.map(({ name, path, icon: Icon }) => (
          <NavLink key={path} to={path} onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold text-(--forest) hover:bg-(--sage) aria-[current=page]:bg-(--sage)">
            <Icon size={20} aria-hidden="true" />
            {name}
            <ChevronRight size={16} className="ml-auto" aria-hidden="true" />
          </NavLink>
        ))}
      </div>
    </>
  );
}

export function MobileNavigation() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia('(width < 48rem)').matches) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <nav aria-label="Mobile navigation" className="mobile-nav md:hidden">
      {primaryItems.map(({ name, path, icon: Icon }) => (
        <NavLink key={path} to={path} className="mobile-tab">
          <span><Icon size={21} aria-hidden="true" /></span>
          {name}
        </NavLink>
      ))}
      <MoreSections key={pathname} active={moreItems.some(item => pathname === item.path)} />
    </nav>
  );
}

const Sidebar = () => {
  return (
    <div className="h-dvh w-64 bg-(--sage) border-r border-gray-200 flex-col fixed left-0 top-0 overflow-y-auto hidden md:flex font-sans">
      {/* Logo */}
      <div className="p-6">
        <BrandLogo to={null} className="w-32" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium ${
                isActive
                  ? 'bg-(--forest) text-white shadow-sm'
                  : 'text-gray-700 hover:bg-white/70 hover:text-gray-900'
              }`
            }
          >
            <item.icon size={20} strokeWidth={2.5} />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Profile (Bottom) */}
      <div className="p-4 border-t border-gray-200">
          <div className="bg-(--clay) rounded-2xl p-4 text-white hover:bg-(--forest) transition cursor-pointer">
              <div className="flex items-center space-x-2 mb-2">
                  <div className="bg-white/20 p-1.5 rounded-lg">
                     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
                  </div>
                 <span className="font-bold">Go Premium</span>
              </div>
              <p className="text-xs text-white">Unlock analytics & more.</p>
          </div>
      </div>
    </div>
  );
};

export default Sidebar;
