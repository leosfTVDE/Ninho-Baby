import { useEffect, useState } from 'react'
import { Button, Card, cx } from '../../components/ui'
import { fetchInvites, type Invite } from '../../lib/invites'
import type { Locale } from '../../domain/types'

const S = {
  'pt-BR': {
    title: '🎟️ Convites para testadores', hint: 'Só você vê esta área. Cada código vale para 1 cadastro. Toque em "Enviar" para mandar o convite.',
    free: 'Disponível', used: 'Usado por', send: 'Enviar', copied: 'Copiado!', more: '+ Gerar mais 5 códigos', left: '{n} disponíveis',
    msg: 'Oi! 💛 Você recebeu um convite para testar o Ninho Baby, o app do enxoval, das roupinhas e dos presentes do bebê.\n\n1. Abra ninhobaby.app\n2. Toque em "Começar agora"\n3. Use o código: {code}\n\nDepois me conta o que achou!',
  },
  'pt-PT': {
    title: '🎟️ Convites para testadores', hint: 'Só você vê esta área. Cada código vale para 1 registo. Toque em "Enviar" para mandar o convite.',
    free: 'Disponível', used: 'Usado por', send: 'Enviar', copied: 'Copiado!', more: '+ Gerar mais 5 códigos', left: '{n} disponíveis',
    msg: 'Olá! 💛 Recebeu um convite para testar o Ninho Baby, a app do enxoval, das roupinhas e dos presentes do bebé.\n\n1. Abra ninhobaby.app\n2. Toque em "Começar agora"\n3. Use o código: {code}\n\nDepois diga-me o que achou!',
  },
  en: {
    title: '🎟️ Tester invites', hint: 'Only you see this. Each code works for 1 sign-up. Tap "Send" to share the invite.',
    free: 'Available', used: 'Used by', send: 'Send', copied: 'Copied!', more: '+ Create 5 more codes', left: '{n} available',
    msg: 'Hi! 💛 You’re invited to test Ninho Baby, the app for baby essentials, clothes and gifts.\n\n1. Open ninhobaby.app\n2. Tap "Start now"\n3. Use the code: {code}\n\nTell me what you think!',
  },
}

/** Owner-only: the tester invite codes (the server answers 403 for everyone else, and then this renders nothing). */
export default function InvitesCard({ locale }: { locale: Locale }) {
  const L = S[locale]
  const [list, setList] = useState<Invite[] | null>(null)
  const [copied, setCopied] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { fetchInvites().then(setList) }, [])
  if (!list) return null

  const send = async (code: string) => {
    const text = L.msg.replace('{code}', code)
    try {
      if (navigator.share) { await navigator.share({ text }); return }
    } catch (e) { if ((e as Error).name === 'AbortError') return }
    await navigator.clipboard.writeText(text)
    setCopied(code); setTimeout(() => setCopied(''), 1500)
  }
  const free = list.filter((i) => !i.usedBy).length

  return (
    <Card className="space-y-3">
      <div className="flex items-baseline justify-between gap-2"><h2 className="font-semibold">{L.title}</h2><span className="text-xs text-stone-500">{L.left.replace('{n}', String(free))}</span></div>
      <p className="text-sm text-stone-500">{L.hint}</p>
      <ul className="divide-y divide-sand-200 dark:divide-stone-800">
        {list.map((i) => (
          <li key={i.code} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className={cx('font-mono text-[15px] font-semibold tracking-wider', i.usedBy && 'text-stone-400 line-through')}>{i.code}</p>
              <p className="truncate text-xs text-stone-500">{i.usedBy ? `${L.used} ${i.usedBy}` : L.free}</p>
            </div>
            {!i.usedBy && <Button variant="secondary" className="shrink-0 px-3 py-1.5 text-sm" onClick={() => send(i.code)}>{copied === i.code ? L.copied : L.send}</Button>}
          </li>
        ))}
      </ul>
      <button type="button" disabled={busy} className="text-sm font-semibold text-brand-600 disabled:opacity-50 dark:text-brand-400"
        onClick={async () => { setBusy(true); const r = await fetchInvites(true); if (r) setList(r); setBusy(false) }}>{L.more}</button>
    </Card>
  )
}
