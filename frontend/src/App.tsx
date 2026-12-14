const QUICK_COMMANDS: string[] = ['AAPL GP', 'NVDA GP', 'MSFT DES', 'SPY GP'];

export default function App() {
  return (
    <div
      style={{
        background: '#0a0a0a',
        color: '#f59e0b',
        minHeight: '100vh',
        width: '100%',
        fontFamily: 'monospace',
      }}
    >
      <header
        style={{
          width: '100%',
          background: '#141414',
          borderBottom: '1px solid #2b2b2b',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              background: '#f59e0b',
              color: '#000',
              fontWeight: 'bold',
              padding: '2px 8px',
              fontSize: '0.8rem',
            }}
          >
            MARKET DESK
          </span>
          <span style={{ color: '#22c55e', fontSize: '0.85rem' }}>● FEED: LOCAL-8080</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {QUICK_COMMANDS.map((preset) => (
            <span
              key={preset}
              style={{
                color: '#fbbf24',
                border: '1px solid #383838',
                padding: '3px 8px',
                fontSize: '0.78rem',
              }}
            >
              {preset}
            </span>
          ))}
        </div>
      </header>
    </div>
  );
}