export default async function handler(req, res) {
  try {
    const [nvdaRes, fxRes] = await Promise.all([
      fetch('https://query1.finance.yahoo.com/v8/finance/chart/NVDA?interval=1d&range=1d', {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      }),
      fetch('https://query1.finance.yahoo.com/v8/finance/chart/MYR=X?interval=1d&range=1d', {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      })
    ]);

    const nvdaJson = await nvdaRes.json();
    const meta = nvdaJson?.chart?.result?.[0]?.meta;
    const price = Number(meta?.regularMarketPrice);
    const prevClose = Number(meta?.chartPreviousClose || meta?.previousClose || price);
    const changePct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

    let fx = 4.18;
    try {
      const fxJson = await fxRes.json();
      const fxVal = Number(fxJson?.chart?.result?.[0]?.meta?.regularMarketPrice);
      if (isFinite(fxVal) && fxVal > 0) fx = fxVal;
    } catch (_) {}

    if (!isFinite(price)) {
      return res.status(502).json({ error: 'Could not read NVDA price' });
    }

    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    return res.status(200).json({ price, prevClose, changePct, fx });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
