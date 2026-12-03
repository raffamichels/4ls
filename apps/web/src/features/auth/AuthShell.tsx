import { InputHTMLAttributes, ReactNode, useState } from 'react';
import { Character } from '../game/Character';

/**
 * Moldura das telas de entrada: a capa do jogo em cima, o formulario embaixo.
 *
 * O topo e so o que o jogo tem: o viajante entre as duas guias, sobre o azul da
 * tinta, e a faixa de correio aereo dos postais separando do papel.
 */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="relative h-[19.5rem] shrink-0 overflow-hidden bg-ink">
        <div className="mx-auto max-w-sm px-6 pt-[calc(env(safe-area-inset-top)+2.25rem)]">
          <p className="font-display text-[2.1rem] font-extrabold leading-none tracking-[-0.02em] text-white">Postcards</p>
          <p className="mt-1.5 font-hand text-[1.55rem] font-bold leading-none text-honey">
            Inglês e espanhol,
            <br />
            uma frase de cada vez.
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-sm items-end justify-center px-4" aria-hidden>
          <Character id="maya" pose="idle" motion="none" className="h-40 w-auto translate-x-3" />
          <Character id="traveler" pose="cheer" className="relative z-10 h-44 w-auto" />
          <Character id="lucia" pose="idle" motion="none" className="h-40 w-auto -translate-x-3" />
        </div>
      </div>
      {/* A mesma borda listrada dos postais. */}
      <div
        className="h-3 shrink-0 border-y-2 border-ink"
        style={{
          background:
            'repeating-linear-gradient(135deg, #1F7A80 0 14px, #FFFBF0 14px 22px, #D9531C 22px 36px, #FFFBF0 36px 44px)',
        }}
        aria-hidden
      />

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-7">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight text-eel [animation-delay:120ms]">
          {title}
        </h1>
        {children}
      </main>
    </div>
  );
}

/**
 * Campo so com o fio embaixo, como na referencia do login. O fio fica caramelo
 * enquanto o campo esta em uso.
 */
export function UnderlineField({
  label,
  icon,
  hint,
  delay = 0,
  type = 'text',
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: 'mail' | 'lock' | 'user';
  hint?: string;
  delay?: number;
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';

  return (
    <label className="mt-5 block animate-rise" style={{ animationDelay: `${delay}ms` }}>
      <span className="text-[13px] font-semibold text-eel">{label}</span>
      <span className="mt-1.5 flex min-h-11 items-center gap-2.5 border-b-2 border-ink/40 transition-colors duration-200 focus-within:border-accent">
        <FieldIcon name={icon} />
        <input
          {...input}
          type={isPassword && show ? 'text' : type}
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-eel outline-none placeholder:text-hare"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
            className={`press -mr-3 flex h-11 w-11 items-center justify-center transition-colors ${
              show ? 'text-accent' : 'text-wolf'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        )}
      </span>
      {hint && <span className="mt-1.5 block text-xs text-wolf">{hint}</span>}
    </label>
  );
}

function FieldIcon({ name }: { name: 'mail' | 'lock' | 'user' }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-wolf" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {name === 'mail' && (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </>
      )}
      {name === 'lock' && (
        <>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </>
      )}
      {name === 'user' && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </>
      )}
    </svg>
  );
}
