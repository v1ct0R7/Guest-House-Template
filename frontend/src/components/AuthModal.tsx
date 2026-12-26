import { useState } from 'react';
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Tab, TabList } from '@fluentui/react-components';
import { GoogleLogin } from '@react-oauth/google';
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

  return <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
    <DialogSurface className="auth-surface">
      <DialogBody>
        <DialogTitle>{t('accountWelcome')}</DialogTitle>
        <DialogContent>
          <p className="dialog-intro">{t('accountIntro')}</p>
          <TabList selectedValue={mode} onTabSelect={(_, data) => { setMode(data.value as 'login' | 'register'); setNotice(''); }}>
            <Tab value="login">{t('signIn')}</Tab><Tab value="register">{t('createAccount')}</Tab>
          </TabList>
          {import.meta.env.VITE_GOOGLE_CLIENT_ID && <div className="google-login">
            <GoogleLogin key={language} locale={language} text={mode === 'register' ? 'signup_with' : 'signin_with'} width="320" shape="pill"
              onSuccess={({ credential }) => credential ? void googleSignIn(credential) : setNotice('Google did not return a sign-in credential.')}
              onError={() => setNotice('Google sign-in failed. Please try again.')} />
            <span className="or-divider">{t('orDivider')}</span>
          </div>}
          <form className="stack-form" onSubmit={submit} noValidate>
            {mode === 'register' && <Field label={t('yourName')} required><Input autoComplete="name" value={name} onChange={(_, d) => setName(d.value)} /></Field>}
            <Field label={t('email')} required validationMessage={emailTouched && !validEmail(email) ? t('emailInvalid') : undefined}>
              <Input type="email" autoComplete="email" value={email} onBlur={() => setEmailTouched(Boolean(email))} onChange={(_, d) => setEmail(d.value)} />
            </Field>
            <Field label={t('password')} required hint={mode === 'register' ? t('passwordHint') : undefined}>
              <Input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(_, d) => setPassword(d.value)} />
            </Field>
            {notice && <p role="status" className={notice.startsWith(`${t('signedInAs')}:`) ? 'inline-success' : 'inline-error'}>{notice}</p>}
            <Button appearance="primary" type="submit" disabled={busy}>{busy ? t('waiting') : mode === 'login' ? t('signIn') : t('createMyAccount')}</Button>
          </form>
        </DialogContent>
      </DialogBody>
    </DialogSurface>
  </Dialog>;
}
