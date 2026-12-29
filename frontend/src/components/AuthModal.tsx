import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import BrandLogo from './BrandLogo';
import { register, signIn, signInWithGoogle } from '../api';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const validEmail = (value: string) => emailPattern.test(value.trim()) && !value.includes('..');

export default function AuthModal({ open, onClose, onAuthenticated }: { open: boolean; onClose: () => void; onAuthenticated: () => Promise<void> }) {
  const { t, language } = useSiteSettings();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    if (!validEmail(email)) return;
    setBusy(true); setNotice('');
    try {
      const result = mode === 'login'
        ? await signIn({ email: email.trim(), password })
        : await register({ name, email: email.trim(), password });
      await onAuthenticated();
      setNotice(`${t('signedInAs')}: ${result.user.name}`);
      window.setTimeout(onClose, 850);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'We could not complete that request.');
    } finally { setBusy(false); }
  }

  async function googleSignIn(credential: string) {
    setBusy(true);
    setNotice('');
    try {
      const result = await signInWithGoogle(credential);
      await onAuthenticated();
      setNotice(`${t('signedInAs')}: ${result.user.name}`);
      window.setTimeout(onClose, 850);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Google sign-in failed.');
    } finally { setBusy(false); }
  }

  const emailError = emailTouched && !validEmail(email);
  const succeeded = notice.startsWith(`${t('signedInAs')}:`);

  return <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent closeLabel={t('close')} className="max-h-[calc(100dvh-1.5rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-xl md:min-h-[42rem] md:max-w-5xl md:grid-cols-[0.85fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink text-ink-foreground md:block">
        <img src="/Picture/vila/entrance.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/25 to-ink/60" />
        <div className="relative flex h-full flex-col justify-between p-9">
          <BrandLogo />
          <p className="max-w-xs text-2xl leading-snug font-semibold text-balance">{t('contactTitle')}</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center p-6 pt-14 sm:p-12">
        <DialogHeader className="gap-3 text-left">
          <DialogTitle className="text-3xl leading-tight font-bold tracking-tight">{t('accountWelcome')}</DialogTitle>
          <DialogDescription className="text-base leading-relaxed">{t('accountIntro')}</DialogDescription>
        </DialogHeader>

        <Tabs className="mt-7" value={mode} onValueChange={(value) => { setMode(value as 'login' | 'register'); setNotice(''); }}>
          <TabsList className="w-full group-data-[orientation=horizontal]/tabs:h-12">
            <TabsTrigger value="login" className="text-base">{t('signIn')}</TabsTrigger>
            <TabsTrigger value="register" className="text-base">{t('createAccount')}</TabsTrigger>
          </TabsList>
        </Tabs>

        <form className="mt-7" onSubmit={submit} noValidate>
          <FieldGroup className="gap-5">
            {import.meta.env.VITE_GOOGLE_CLIENT_ID && <>
              <div className="flex min-h-11 justify-center [color-scheme:light]">
                <GoogleLogin key={`${language}-${mode}`} locale={language} text={mode === 'register' ? 'signup_with' : 'signin_with'} size="large" width="300"
                  onSuccess={({ credential }) => credential ? void googleSignIn(credential) : setNotice('Google did not return a sign-in credential.')}
                  onError={() => setNotice('Google sign-in failed. Please try again.')} />
              </div>
              <FieldSeparator>{t('orDivider')}</FieldSeparator>
            </>}
            {mode === 'register' && <Field>
              <FieldLabel htmlFor="auth-name">{t('yourName')}</FieldLabel>
              <Input id="auth-name" className="h-12 md:text-base" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
            </Field>}
            <Field data-invalid={emailError || undefined}>
              <FieldLabel htmlFor="auth-email">{t('email')}</FieldLabel>
              <Input id="auth-email" className="h-12 md:text-base" type="email" autoComplete="email" required value={email} aria-invalid={emailError || undefined}
                aria-describedby={emailError ? 'auth-email-error' : undefined}
                onBlur={() => setEmailTouched(Boolean(email))} onChange={(event) => setEmail(event.target.value)} />
              {emailError && <FieldError id="auth-email-error">{t('emailInvalid')}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="auth-password">{t('password')}</FieldLabel>
              <InputGroup className="h-12">
                <InputGroupInput id="auth-password" className="h-full md:text-base" type={showPassword ? 'text' : 'password'} required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'} aria-describedby={mode === 'register' ? 'auth-password-hint' : undefined}
                  value={password} onChange={(event) => setPassword(event.target.value)} />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-sm" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? t('hidePassword') : t('showPassword')}>{showPassword ? <EyeOff /> : <Eye />}</InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {mode === 'register' && <FieldDescription id="auth-password-hint">{t('passwordHint')}</FieldDescription>}
            </Field>
            {notice && <Alert role="status" variant={succeeded ? 'default' : 'destructive'}><AlertDescription className={succeeded ? 'text-success' : undefined}>{notice}</AlertDescription></Alert>}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? t('waiting') : mode === 'login' ? t('signIn') : t('createMyAccount')}</Button>
          </FieldGroup>
        </form>
      </div>
    </DialogContent>
  </Dialog>;
}
