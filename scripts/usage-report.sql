-- Apply migrations/0013_usage.sql before deploying both Workers.
-- Read-only report: npx wrangler d1 execute antrosphere --remote --file=scripts/usage-report.sql
-- Browser cohorts, separate for each site; clearing storage creates a new browser identity.
-- Counts are unique browsers, not raw pageviews. D1/D7/D30 use exact return days and only mature cohorts.

SELECT site, page, event, target, count(DISTINCT visitor_id) AS browsers
FROM usage_days
WHERE day >= date('now', '+7 hours', '-29 days')
GROUP BY site, page, event, target ORDER BY site, page, event, browsers DESC;

WITH landing AS (
  SELECT DISTINCT site, visitor_id, day FROM usage_days
  WHERE page = 'landing' AND event = 'view' AND day >= date('now', '+7 hours', '-29 days')
), acted AS (
  SELECT DISTINCT site, visitor_id, day FROM usage_days
  WHERE page = 'landing' AND event IN ('enter', 'feature')
)
SELECT l.site, count(*) AS landing_browser_days,
  sum(a.visitor_id IS NOT NULL) AS acted_browser_days,
  round(100.0 * sum(a.visitor_id IS NOT NULL) / count(*), 1) AS action_percent
FROM landing l LEFT JOIN acted a USING (site, visitor_id, day) GROUP BY l.site;

WITH offsets(n) AS (VALUES (1), (7), (30)), cohorts AS (
  SELECT v.id, v.site, v.first_day, o.n FROM usage_visitors v CROSS JOIN offsets o
  WHERE v.first_day <= date('now', '+7 hours', printf('-%d days', o.n))
    AND v.first_day >= date('now', '+7 hours', '-89 days')
)
SELECT c.site, c.n AS return_day, count(*) AS mature_browsers,
  sum(EXISTS (SELECT 1 FROM usage_days d WHERE d.site = c.site AND d.visitor_id = c.id AND d.day = date(c.first_day, printf('+%d days', c.n)))) AS returned_browsers,
  round(100.0 * sum(EXISTS (SELECT 1 FROM usage_days d WHERE d.site = c.site AND d.visitor_id = c.id AND d.day = date(c.first_day, printf('+%d days', c.n)))) / count(*), 1) AS return_percent
FROM cohorts c GROUP BY c.site, c.n ORDER BY c.site, c.n;
