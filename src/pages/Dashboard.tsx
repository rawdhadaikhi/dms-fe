/**
 * src/pages/DashboardPage.tsx
 * IDMS Analytics Dashboard — clean version, no workflow cards, no i18n dependency.
 */

import { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Heading,
  Icon,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell,
  Legend, Pie, PieChart, RadialBar, RadialBarChart,
  ResponsiveContainer, Tooltip as ReTooltip, XAxis, YAxis,
} from "recharts";
import {
  FiActivity, FiAlertTriangle, FiCheckCircle, FiFile,
  FiGitBranch, FiHardDrive, FiRefreshCw, FiTrendingUp,
  FiUsers, FiXCircle, FiZap,
} from "react-icons/fi";

// ✅ Correct import — AnalyticsSummary lives in documents.services.ts
import { documentsService } from "../services/documents.services";
import type { AnalyticsSummary } from "../services/documents.services";
import { api } from "../services/api.services";

// ── Color palette ─────────────────────────────────────────────────────────────

const COLORS: Record<string, string> = {
  analyzed: "#10b981", to_verify: "#f59e0b", uploaded: "#6b7280", failed:  "#ef4444",
  draft:    "#6b7280", active:    "#10b981", archived: "#8b5cf6", expired: "#ef4444",
  pdf:      "#ef4444", docx:      "#3b82f6", txt:      "#6b7280", eml:     "#f59e0b",
  msg:      "#8b5cf6",
  contract: "#6366f1", invoice:   "#f59e0b", report:   "#10b981", email:   "#3b82f6",
  other:    "#6b7280",
};
const PRIMARY = "#6366f1";

// ── Log type ──────────────────────────────────────────────────────────────────

interface LogEntry {
  _id:       string;
  action:    string;
  status:    string;
  timestamp: string;
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function formatBytes(b: number): string {
  if (b === 0)           return "0 B";
  if (b < 1_024)         return `${b} B`;
  if (b < 1_048_576)     return `${(b / 1_024).toFixed(1)} KB`;
  if (b < 1_073_741_824) return `${(b / 1_048_576).toFixed(1)} MB`;
  return `${(b / 1_073_741_824).toFixed(2)} GB`;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function shortDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} `
       + `${d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
}

function confidenceColor(r: number): string {
  return r >= 80 ? "green.500" : r >= 60 ? "yellow.500" : "red.500";
}

function dictToChart(dict: Record<string, number>) {
  return Object.entries(dict).map(([key, value]) => ({
    name: key, value, fill: COLORS[key] ?? PRIMARY,
  }));
}

// ── Sub-components ────────────────────────────────────────────────────────────

function KpiCard({ label, value, icon, sub, valueColor, isLoading }: {
  label: string; value: string | number; icon: typeof FiFile;
  sub?: string; valueColor?: string; isLoading?: boolean;
}) {
  const bg        = useColorModeValue("white", "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const iconBg    = useColorModeValue("purple.50", "purple.900");
  const iconColor = useColorModeValue("purple.600", "purple.300");
  const subClr    = useColorModeValue("gray.500", "gray.400");
  return (
    <Box bg={bg} p={5} borderRadius="xl" boxShadow="sm" borderWidth="1px"
      borderColor={border} transition="box-shadow 0.2s" _hover={{ boxShadow: "md" }}>
      <Flex align="center" justify="space-between" gap={4}>
        <Box flex={1} minW={0}>
          <Text fontSize="xs" fontWeight="semibold" color={subClr}
            textTransform="uppercase" letterSpacing="wide" mb={1}>{label}</Text>
          {isLoading
            ? <Skeleton h="32px" w="60%" borderRadius="md" />
            : <Text fontSize="2xl" fontWeight="bold" color={valueColor} noOfLines={1}>{value}</Text>}
          {sub && !isLoading && <Text fontSize="xs" color={subClr} mt={1}>{sub}</Text>}
        </Box>
        <Flex w="48px" h="48px" borderRadius="lg" bg={iconBg}
          align="center" justify="center" color={iconColor} flexShrink={0}>
          <Icon as={icon} boxSize={5} />
        </Flex>
      </Flex>
    </Box>
  );
}

function ChartCard({ title, isLoading, children, minH = "270px" }: {
  title: string; isLoading?: boolean; children: React.ReactNode; minH?: string;
}) {
  const bg     = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const lc     = useColorModeValue("gray.700", "gray.200");
  return (
    <Box bg={bg} p={5} borderRadius="xl" boxShadow="sm"
      borderWidth="1px" borderColor={border} minH={minH}>
      <Text fontSize="sm" fontWeight="semibold" mb={4} color={lc}>{title}</Text>
      {isLoading
        ? <Stack spacing={3}><Skeleton h="20px" /><Skeleton h="20px" w="80%" />
            <Skeleton h="140px" borderRadius="md" /></Stack>
        : children}
    </Box>
  );
}

function SmallStat({ label, value, icon, isLoading }: {
  label: string; value: string; icon: typeof FiFile; isLoading?: boolean;
}) {
  const bg        = useColorModeValue("white", "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const iconBg    = useColorModeValue("purple.50", "purple.900");
  const iconColor = useColorModeValue("purple.600", "purple.300");
  const subClr    = useColorModeValue("gray.500", "gray.400");
  return (
    <Box bg={bg} p={4} borderRadius="xl" boxShadow="sm" borderWidth="1px"
      borderColor={border} transition="box-shadow 0.2s" _hover={{ boxShadow: "md" }}>
      <HStack spacing={3}>
        <Flex w="40px" h="40px" borderRadius="lg" bg={iconBg}
          align="center" justify="center" color={iconColor} flexShrink={0}>
          <Icon as={icon} boxSize={4} />
        </Flex>
        <Box>
          <Text fontSize="xs" color={subClr} fontWeight="medium">{label}</Text>
          {isLoading ? <Skeleton h="20px" w="80px" mt={1} />
            : <Text fontSize="lg" fontWeight="bold">{value}</Text>}
        </Box>
      </HStack>
    </Box>
  );
}

function PieLabel(props: Record<string, unknown>) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props as {
    cx: number; cy: number; midAngle: number;
    innerRadius: number; outerRadius: number; percent: number;
  };
  if (percent < 0.05) return null;
  const RAD = Math.PI / 180;
  const r   = innerRadius + (outerRadius - innerRadius) * 0.6;
  return (
    <text x={cx + r * Math.cos(-midAngle * RAD)} y={cy + r * Math.sin(-midAngle * RAD)}
      fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

function LogBadge({ status }: { status: string }) {
  const map: Record<string, { scheme: string; icon: typeof FiCheckCircle }> = {
    success: { scheme: "green",  icon: FiCheckCircle   },
    failed:  { scheme: "red",    icon: FiXCircle       },
    partial: { scheme: "yellow", icon: FiAlertTriangle },
  };
  const c = map[status] ?? { scheme: "gray", icon: FiActivity };
  return (
    <Badge colorScheme={c.scheme} borderRadius="full" px={2} fontSize="10px">
      <HStack spacing={1}>
        <Icon as={c.icon} boxSize={3} />
        <Text>{status}</Text>
      </HStack>
    </Badge>
  );
}

function ExpiringCard({ doc }: {
  doc: { id: string; docName: string; deadline: string; days_left: number };
}) {
  const bg     = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("orange.200", "orange.700");
  const sub    = useColorModeValue("gray.500", "gray.400");
  const urgency = doc.days_left === 0 ? "red" : doc.days_left <= 2 ? "orange" : "yellow";
  return (
    <Box bg={bg} p={4} borderRadius="xl" boxShadow="sm"
      borderWidth="1px" borderColor={border}>
      <HStack justify="space-between" align="start">
        <Box flex={1} minW={0}>
          <Text fontSize="sm" fontWeight="semibold" noOfLines={1}>{doc.docName}</Text>
          <Text fontSize="xs" color={sub} mt={0.5}>
            {new Date(doc.deadline).toLocaleDateString("en-US",
              { day: "numeric", month: "short", year: "numeric" })}
          </Text>
        </Box>
        <Badge colorScheme={urgency} borderRadius="full" px={2} flexShrink={0}>
          {doc.days_left === 0 ? "Today" : `${doc.days_left}d left`}
        </Badge>
      </HStack>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData]               = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [logs, setLogs]               = useState<LogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  const headingColor = useColorModeValue("gray.800", "white");
  const subColor     = useColorModeValue("gray.500", "gray.400");
  const tickColor    = useColorModeValue("#6b7280", "#9ca3af");
  const gridColor    = useColorModeValue("#f3f4f6", "#374151");
  const langBg       = useColorModeValue("gray.50", "gray.700");
  const logRowHover  = useColorModeValue("gray.50", "gray.700");
  const dividerClr   = useColorModeValue("gray.100", "gray.700");
  const emptyColor   = useColorModeValue("gray.400", "gray.500");

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await api.get<{ logs: LogEntry[] }>("/logs/?limit=8");
      setLogs(res.data.logs);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await documentsService.getAnalytics());
    } catch {
      setError("Failed to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
    void fetchLogs();
  }, [fetchData, fetchLogs]);

  // ── Chart data ──────────────────────────────────────────────────────────────
  const uploadTrend   = (data?.uploads_last_30_days ?? []).map((d) => ({
    date: shortDate(d.date), count: d.count,
  }));
  const typeData      = data ? dictToChart(data.by_type)      : [];
  const lifecycleData = data ? dictToChart(data.by_lifecycle) : [];
  const formatData    = data ? dictToChart(data.by_format)    : [];

  const confRate    = data?.high_confidence_rate ?? 0;
  const totalActive = data?.by_lifecycle?.["active"] ?? 0;
  const expiring    = data?.expiring_soon ?? [];

  return (
    <Stack spacing={5}>

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <Flex align="center" justify="space-between" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="lg" color={headingColor}>Analytics Dashboard</Heading>
          <Text fontSize="sm" color={subColor} mt={0.5}>
            System-wide document intelligence overview
          </Text>
        </Box>
        <HStack spacing={3}>
          {data && (
            <Text fontSize="xs" color={subColor}>
              Last updated: {new Date(data.generated_at).toLocaleTimeString()}
            </Text>
          )}
          <Tooltip label="Refresh data">
            <Button size="sm" leftIcon={<Icon as={FiRefreshCw} />}
              onClick={() => { void fetchData(); void fetchLogs(); }}
              isLoading={loading} variant="outline" colorScheme="purple">
              Refresh
            </Button>
          </Tooltip>
        </HStack>
      </Flex>

      {error && (
        <Box p={3} bg={useColorModeValue("red.50", "red.900")} borderRadius="md"
          borderWidth="1px" borderColor={useColorModeValue("red.200", "red.700")}>
          <Text color="red.600" fontSize="sm">{error}</Text>
        </Box>
      )}

      {/* ── Row 1: KPI cards ─────────────────────────────────────────────── */}
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
        <KpiCard label="Total Documents"
          value={(data?.total_documents ?? 0).toLocaleString()} icon={FiFile}
          sub={`${(data?.uploads_this_month ?? 0).toLocaleString()} uploads this month`}
          isLoading={loading} />
        <KpiCard label="Active Documents"
          value={totalActive.toLocaleString()} icon={FiActivity}
          sub={`${(data?.uploads_this_week ?? 0).toLocaleString()} uploaded this week`}
          isLoading={loading} />
        <KpiCard label="AI Confidence Rate"
          value={`${confRate.toFixed(1)}%`} icon={FiZap}
          sub={`Avg score: ${((data?.avg_confidence ?? 0) * 100).toFixed(1)}%`}
          valueColor={confidenceColor(confRate)} isLoading={loading} />
        <KpiCard label="Total Storage"
          value={formatBytes(data?.total_size_bytes ?? 0)} icon={FiHardDrive}
          sub={`Avg: ${formatBytes(data?.average_size_bytes ?? 0)} / doc`}
          isLoading={loading} />
      </SimpleGrid>

      {/* ── Expiring soon (only shown when docs are expiring) ────────────── */}
      {expiring.length > 0 && (
        <Box>
          <HStack mb={2} spacing={2}>
            <Icon as={FiAlertTriangle} color="orange.400" boxSize={4} />
            <Text fontSize="sm" fontWeight="semibold" color="orange.500">
              Expiring Within 7 Days
            </Text>
            <Badge colorScheme="orange" borderRadius="full">{expiring.length}</Badge>
          </HStack>
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={3}>
            {expiring.map((doc) => <ExpiringCard key={doc.id} doc={doc} />)}
          </SimpleGrid>
        </Box>
      )}

      {/* ── Row 2: Upload trend + Document types ─────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
        <ChartCard title="Upload Activity — Last 30 Days" isLoading={loading}>
          <ResponsiveContainer width="100%" height={205}>
            <AreaChart data={uploadTrend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="uploadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={PRIMARY} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={PRIMARY} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }}
                interval={4} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number) => [v, "Uploads"]} />
              <Area type="monotone" dataKey="count" stroke={PRIMARY} strokeWidth={2}
                fill="url(#uploadGrad)" dot={false} activeDot={{ r: 4, fill: PRIMARY }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Document Types" isLoading={loading}>
          <ResponsiveContainer width="100%" height={205}>
            <PieChart>
              <Pie data={typeData} cx="50%" cy="50%" outerRadius={78}
                dataKey="value" labelLine={false} label={(p) => <PieLabel {...p} />}>
                {typeData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Pie>
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </SimpleGrid>

      {/* ── Row 3: Lifecycle + Format ─────────────────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
        <ChartCard title="Lifecycle Status Distribution" isLoading={loading}>
          <ResponsiveContainer width="100%" height={205}>
            <BarChart data={lifecycleData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {lifecycleData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Format Breakdown" isLoading={loading}>
          <ResponsiveContainer width="100%" height={205}>
            <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="90%"
              data={formatData} startAngle={90} endAngle={-270}>
              <RadialBar dataKey="value" background={{ fill: gridColor }} cornerRadius={4}
                label={{ position: "insideStart", fill: "#fff", fontSize: 10, fontWeight: 600 }}>
                {formatData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </RadialBar>
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number, _n: string, p: { payload?: { name?: string } }) =>
                  [v, p.payload?.name ?? ""]} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }}
                formatter={(_v, e) =>
                  (e as { payload?: { name?: string } }).payload?.name ?? _v} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>
      </SimpleGrid>

      {/* ── Row 4: Stats + Language side by side ─────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>

        <SimpleGrid columns={{ base: 2, sm: 2 }} spacing={3}>
          <SmallStat label="Total Versions"
            value={(data?.total_versions ?? 0).toLocaleString()}
            icon={FiGitBranch} isLoading={loading} />
          <SmallStat label="Multi-version Docs"
            value={(data?.documents_with_multiple_versions ?? 0).toLocaleString()}
            icon={FiTrendingUp} isLoading={loading} />
          <SmallStat label="Active Users (7d)"
            value={(data?.active_users_last_7_days ?? 0).toLocaleString()}
            icon={FiUsers} isLoading={loading} />
          <SmallStat label="Total Users"
            value={(data?.total_users ?? 0).toLocaleString()}
            icon={FiUsers} isLoading={loading} />
        </SimpleGrid>

        <ChartCard title="Documents by Language" isLoading={loading} minH="auto">
          {(data?.by_language?.length ?? 0) === 0 && !loading
            ? <Flex h="50px" align="center" justify="center">
                <Text fontSize="sm" color={emptyColor}>No language data yet</Text>
              </Flex>
            : <SimpleGrid columns={{ base: 2, sm: 4 }} spacing={2}>
                {(data?.by_language ?? []).slice(0, 8).map((lang) => (
                  <Box key={lang.code} p={2} borderRadius="lg" bg={langBg} textAlign="center">
                    <Text fontSize="lg" fontWeight="bold" color={PRIMARY}>
                      {lang.count.toLocaleString()}
                    </Text>
                    <Text fontSize="xs" color={subColor} noOfLines={1}>
                      {lang.name && lang.name !== "??" ? lang.name : lang.code}
                    </Text>
                  </Box>
                ))}
              </SimpleGrid>
          }
        </ChartCard>
      </SimpleGrid>

      {/* ── Row 5: Recent activity logs ──────────────────────────────────── */}
      <ChartCard title="Recent Activity Logs" isLoading={logsLoading} minH="auto">
        {logs.length === 0 && !logsLoading
          ? <Flex h="50px" align="center" justify="center">
              <Text fontSize="sm" color={emptyColor}>No logs yet</Text>
            </Flex>
          : <Stack spacing={0}>
              {(logsLoading ? Array(5).fill(null) : logs).map((log, i) => (
                <Box key={log?._id ?? i} borderTopWidth={i === 0 ? 0 : "1px"}
                  borderColor={dividerClr}>
                  {logsLoading
                    ? <Flex align="center" justify="space-between" py={2} gap={3}>
                        <Skeleton h="14px" flex={1} />
                        <Skeleton h="14px" w="80px" />
                        <Skeleton h="20px" w="60px" borderRadius="full" />
                      </Flex>
                    : <Flex align="center" justify="space-between" py={2} px={1} gap={3}
                        borderRadius="md" _hover={{ bg: logRowHover }}
                        transition="background 0.15s">
                        <Text fontSize="xs" fontWeight="medium" flex={1} noOfLines={1}>
                          {log.action}
                        </Text>
                        <Text fontSize="xs" color={subColor} flexShrink={0}>
                          {log.timestamp ? shortDateTime(log.timestamp) : "—"}
                        </Text>
                        <LogBadge status={log.status} />
                      </Flex>
                  }
                </Box>
              ))}
            </Stack>
        }
      </ChartCard>

    </Stack>
  );
}