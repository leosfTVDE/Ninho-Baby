import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { I18nProvider, useI18n } from './i18n'
import { saveSettings, useActiveBaby, useSettings } from './db/hooks'
import HowItWorks from './features/help/HowItWorks'
import { IconGear, IconGift, IconHome, IconList, IconShirt } from './components/icons'
import { cx } from './components/ui'
import Onboarding from './features/onboarding/Onboarding'
import InviteGate from './features/onboarding/InviteGate'
import Welcome from './features/onboarding/Welcome'
import EnxovalReady from './features/onboarding/EnxovalReady'
import GiftBonus from './features/onboarding/GiftBonus'
import { PullToRefresh } from './components/PullToRefresh'
import AuthScreen, { type AuthMode } from './features/auth/AuthScreen'
import { LAST_EMAIL, useAuth } from './lib/auth'
import Home from './features/home/Home'
import { nextStepOf } from './features/home/FirstSteps'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/db'
import EnxovalPage from './features/enxoval/EnxovalPage'
import WardrobePage from './features/wardrobe/WardrobePage'
import GiftsPage from './features/gifts/GiftsPage'
import PublicGiftList from './features/gifts/PublicGiftList'
import PublicFamily from './features/family/PublicFamily'
import FamilyPage from './features/family/FamilyPage'
import { useFamilySync } from './features/family/sync'
import SettingsPage from './features/settings/SettingsPage'
import type { Settings } from './domain/types'

function useTheme(theme: Settings['theme'] | undefined) {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || ((theme ?? 'system') === 'system' && mq.matches))
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

export default function App() {
  const settings = useSettings()
  const baby = useActiveBaby()
  const { pathname } = useLocation()
  const auth = useAuth()
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [entry, setEntry] = useState<null | 'invite' | 'quiz'>(null)
  const navigate = useNavigate()
  const step = settings?.onbStep ?? (settings?.welcomeSummary ? 'result' : undefined)
  useTheme(settings?.theme)
  useEffect(() => { if (settings) document.documentElement.lang = settings.locale }, [settings?.locale])

  // Public gift list: no account, no onboarding, guest's own language.
  if (pathname.startsWith('/l/') || pathname.startsWith('/f/')) {
    return (
      <Routes>
        <Route path="/l/:slug" element={<PublicGiftList />} />
        <Route path="/f/:slug" element={<PublicFamily />} />
      </Routes>
    )
  }

  if (!settings || baby === undefined || auth.status === 'loading') return <div className="grid min-h-screen place-items-center text-stone-400">…</div>

  return (
    <I18nProvider locale={settings.locale}>
      {auth.status === 'recovery' ? (
        <AuthScreen mode="newPassword" />
      ) : auth.status === 'out' ? (
        settings.onboarded && baby && step === 'result' ? (
          <EnxovalReady baby={baby} settings={settings} onNext={() => saveSettings({ onbStep: 'account' })} />
        ) : settings.onboarded && baby && step === 'account' ? (
          // The account comes after the value: it saves this enxoval and unlocks the family link.
          <AuthScreen mode={authMode ?? 'signup'} saveFor={baby.name} inviteCode={settings.inviteCode} inviteOk={settings.inviteOk} onBack={() => saveSettings({ onbStep: 'result' })} key="save" />
        ) : settings.onboarded && baby ? (
          // This phone already has the baby's data: the person almost certainly has an account → "Entrar".
          <AuthScreen mode="login" existing lastEmail={localStorage.getItem(LAST_EMAIL) ?? undefined} key="existing" />
        ) : authMode ? (
          <AuthScreen mode={authMode} onBack={() => setAuthMode(null)} key={authMode} />
        ) : entry === 'invite' ? (
          <InviteGate settings={settings} onValid={() => setEntry('quiz')} onBack={() => setEntry(null)} onNoCode={() => setEntry('quiz')} />
        ) : entry === 'quiz' ? (
          <Onboarding settings={settings} onExit={() => setEntry(null)} />
        ) : (
          <Welcome settings={settings} onStart={() => setEntry('quiz')} onInvite={() => setEntry('invite')} onLogin={() => setAuthMode('login')} />
        )
      ) : !settings.onboarded || !baby ? (
        <Onboarding settings={settings} />
      ) : step === 'result' ? (
        <EnxovalReady baby={baby} settings={settings} onNext={() => saveSettings({ onbStep: 'bonus', welcomeSummary: false })} />
      ) : step === 'account' || step === 'bonus' ? (
        // Plans (when billing is on) will come right after this screen.
        <GiftBonus baby={baby} settings={settings} onDone={() => navigate('/', { replace: true })} />
      ) : (
        <Shell settings={settings} babyId={baby.id}>
          <Routes>
            <Route path="/" element={<Home baby={baby} settings={settings} />} />
            <Route path="/enxoval" element={<EnxovalPage baby={baby} settings={settings} />} />
            <Route path="/guarda-roupa" element={<WardrobePage baby={baby} settings={settings} />} />
            <Route path="/presentes" element={<GiftsPage baby={baby} settings={settings} />} />
            <Route path="/ajustes" element={<SettingsPage baby={baby} settings={settings} />} />
            <Route path="/familia" element={<FamilyPage baby={baby} settings={settings} />} />
            <Route path="*" element={<Home baby={baby} settings={settings} />} />
          </Routes>
          <TourGate settings={settings} />
          <FamilySync baby={baby} settings={settings} />
        </Shell>
      )}
    </I18nProvider>
  )
}

function Shell({ children, settings, babyId }: { children: React.ReactNode; settings: Settings; babyId: string }) {
  const { t } = useI18n()
  // Dot on the tab where the "Próximo passo" lives (family lives on Início).
  const garments = useLiveQuery(() => db.garments.where('babyId').equals(babyId).count(), [babyId]) ?? 0
  const next = nextStepOf(settings, garments)
  const dotTab = next ? (next.key === 'family' ? '/' : '/' + next.to.split(/[/?]/)[1]) : null
  const links = [
    { to: '/', label: t('nav.home'), Icon: IconHome },
    { to: '/enxoval', label: t('nav.enxoval'), Icon: IconList },
    { to: '/guarda-roupa', label: t('nav.wardrobe'), Icon: IconShirt },
    { to: '/presentes', label: t('nav.gifts'), Icon: IconGift },
    { to: '/ajustes', label: t('nav.settings'), Icon: IconGear },
  ]
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 p-5 md:flex">
        <div className="mb-6 flex items-center gap-2 text-xl font-bold"><img src="/favicon.svg" alt="" className="h-8 w-8" /> Ninho Baby</div>
        {links.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-400' : 'text-stone-600 hover:bg-sand-100 dark:text-stone-400 dark:hover:bg-stone-900')}>
            <Icon /> {label}
          </NavLink>
        ))}
      </aside>
      <PullToRefresh />
      <main className="safe-top w-full min-w-0 px-4 pb-28 pt-6 md:px-8 md:pb-10">{children}</main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-sand-200 bg-sand-50/95 backdrop-blur md:hidden dark:border-stone-800 dark:bg-stone-950/95">
        {links.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-brand-700 dark:text-brand-400' : 'text-stone-600 dark:text-stone-400')}>
            {({ isActive }) => (<>
              <Icon /> {label}
              {dotTab === to && !isActive && <span aria-hidden className="absolute top-1.5 left-1/2 ml-2.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-2 ring-sand-50 dark:ring-stone-950" />}
            </>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/** Shows "Como funciona" once after onboarding, and whenever ?tour=1 is in the URL. */
function TourGate({ settings }: { settings: Settings }) {
  const [params, setParams] = useSearchParams()
  if (settings.seenTour && !params.has('tour')) return null
  return (
    <HowItWorks
      onClose={() => {
        if (!settings.seenTour) saveSettings({ seenTour: true })
        if (params.has('tour')) { params.delete('tour'); setParams(params, { replace: true }) }
      }}
    />
  )
}

/** Keeps the family links' public snapshots up to date (logged-in only). */
function FamilySync({ baby, settings }: { baby: import('./domain/types').Baby; settings: Settings }) {
  useFamilySync(baby, settings)
  return null
}
