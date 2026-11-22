import express from 'express';
import cors from 'cors';
import { featureFlags, userCohorts } from './data.js';

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

let flags = [...featureFlags];

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'feature-flag-rollout-lab', timestamp: new Date().toISOString() });
});

app.get('/api/flags', (req, res) => {
  res.json({
    flags,
    summary: {
      total: flags.length,
      activeCanary: flags.filter(f => f.state === 'CANARY_ACTIVE').length,
      generalAvailability: flags.filter(f => f.state === 'GA_HEALTHY').length,
      killswitched: flags.filter(f => f.state === 'KILLSWITCH_TRIPPED').length,
      warningCount: flags.filter(f => f.guardrailStatus === 'WARNING').length
    }
  });
});

app.post('/api/flags/:flagKey/rollout', (req, res) => {
  const { flagKey } = req.params;
  const { percentage } = req.body;
  const flag = flags.find(f => f.flagKey === flagKey);
  if (!flag) return res.status(404).json({ error: 'Flag not found' });

  flag.rolloutPercentage = Number(percentage);
  if (flag.rolloutPercentage === 0) flag.state = 'SCHEDULED';
  else if (flag.rolloutPercentage === 100) flag.state = 'GA_HEALTHY';
  else flag.state = 'CANARY_ACTIVE';

  res.json({ message: `Updated rollout percentage to ${percentage}%`, flag });
});

app.post('/api/flags/:flagKey/killswitch', (req, res) => {
  const { flagKey } = req.params;
  const flag = flags.find(f => f.flagKey === flagKey);
  if (!flag) return res.status(404).json({ error: 'Flag not found' });

  flag.rolloutPercentage = 0;
  flag.state = 'KILLSWITCH_TRIPPED';
  flag.guardrailStatus = 'BREACHED_CRITICAL';

  res.json({ message: `Emergency Killswitch Engaged for ${flagKey}`, flag });
});

app.get('/api/cohorts', (req, res) => {
  res.json({ cohorts: userCohorts });
});

app.listen(PORT, () => {
  console.log(`Feature Flag Rollout Lab API running on port ${PORT}`);
});
