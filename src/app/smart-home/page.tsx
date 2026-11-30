import "./smart-home.css";

export const metadata = { title: "Smart Home | Brookline Dashboard" };

export default function SmartHomePage() {
  return <main className="smart-home">
    <header className="smart-header">
      <a href="/">← Dashboard</a>
      <div><small>YOUR SPACE / CONNECTED</small><h1>Smart Home</h1></div>
      <button id="smart-refresh" type="button">Refresh</button>
    </header>
    <section className="smart-summary">
      <div><small>HOME CONTROL</small><h2>Make yourself at home.</h2><p id="smart-status" role="status" aria-live="polite">Connect to your home to get started.</p></div>
      <div className="smart-count"><strong id="smart-count">—</strong><small>DEVICES ON</small></div>
    </section>
    <form id="smart-login" className="smart-login">
      <label htmlFor="smart-key">Dashboard access key</label>
      <input id="smart-key" type="password" autoComplete="off" required />
      <button type="submit">Connect</button>
    </form>
    <div id="smart-devices" />
    <footer className="smart-footer"><span>Powered by Alexa Cloud · Experimental</span><button id="smart-lock" type="button">Lock controls</button></footer>
    <noscript>JavaScript must be enabled for device controls.</noscript>
    {/* Independent ES5 script does not require React hydration on iOS 10. */}
    {/* eslint-disable-next-line @next/next/no-sync-scripts */}
    <script src="/smart-home.js" defer />
  </main>;
}
