/**
 * src/pages/DashboardPage.tsx
 *
 * Professional analytics dashboard for the IDMS PFE project.
 * Fetches /analytics/summary and renders KPI cards, trend charts,
 * distribution charts, and workflow stats.
 */

import { useCallback, useEffect, useState } from "react";
import {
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
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FiActivity,
  FiCheckCircle,
  FiClock,
  FiFile,
  FiGitBranch,
  FiHardDrive,
  FiRefreshCw,
  FiTrendingUp,
  FiUsers,
  FiZap,
} from "react-icons/fi";
import { documentsService } from "../services/documents.services";
import type { AnalyticsSummary } from "../types/analytics";

// ── Color palette ─────────────────────────────────────────────────────────────

const COLORS: Record<string, string> = {
  // AI status
  analyzed:    "#10b981",
  to_verify:   "#f59e0b",
  uploaded:    "#6b7280",
  failed:      "#ef4444",
  // Lifecycle
  draft:       "#6b7280",
  active:      "#10b981",
  archived:    "#8b5cf6",
  expired:     "#ef4444",
  // Formats
  pdf:         "#ef4444",
  docx:        "#3b82f6",
  txt:         "#6b7280",
  eml:         "#f59e0b",
  msg:         "#8b5cf6",
  // Doc types
  contract:    "#6366f1",
  invoice:     "#f59e0b",
  report:      "#10b981",
  email:       "#3b82f6",
  other:       "#6b7280",
  // Workflow instance statuses (WorkflowStatus enum values)
  in_progress: "#6366f1",
  completed:   "#10b981",
  rejected:    "#ef4444",
  cancelled:   "#6b7280",
};

const PRIMARY = "#6366f1";

// ── Utilities ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1_024)       return `${bytes} B`;
  if (bytes < 1_048_576)   return `${(bytes / 1_024).toFixed(1)} KB`;
  if (bytes < 1_073_741_824) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${(bytes / 1_073_741_824).toFixed(2)} GB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function confidenceColor(rate: number): string {
  if (rate >= 80) return "green.500";
  if (rate >= 60) return "yellow.500";
  return "red.500";
}

/** Convert a plain {key: count} dict into recharts-friendly data. */
function dictToChartData(
  dict: Record<string, number>
): { name: string; value: number; fill: string }[] {
  return Object.entries(dict).map(([key, value]) => ({
    name:  key,
    value,
    fill:  COLORS[key] ?? PRIMARY,
  }));
}

// ── Re-usable sub-components ──────────────────────────────────────────────────

interface KpiCardProps {
  label:       string;
  value:       string | number;
  icon:        typeof FiFile;
  sub?:        string;
  valueColor?: string;
  isLoading?:  boolean;
}

function KpiCard({ label, value, icon, sub, valueColor, isLoading }: KpiCardProps) {
  const bg        = useColorModeValue("white", "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const iconBg    = useColorModeValue("purple.50", "purple.900");
  const iconColor = useColorModeValue("purple.600", "purple.300");
  const subColor  = useColorModeValue("gray.500", "gray.400");

  return (
    <Box
      bg={bg} p={5} borderRadius="xl" boxShadow="sm"
      borderWidth="1px" borderColor={border}
      transition="box-shadow 0.2s" _hover={{ boxShadow: "md" }}
    >
      <Flex align="center" justify="space-between" gap={4}>
        <Box flex={1} minW={0}>
          <Text
            fontSize="xs" fontWeight="semibold" color={subColor}
            textTransform="uppercase" letterSpacing="wide" mb={1}
          >
            {label}
          </Text>
          {isLoading
            ? <Skeleton h="32px" w="60%" borderRadius="md" />
            : <Text fontSize="2xl" fontWeight="bold" color={valueColor} noOfLines={1}>{value}</Text>
          }
          {sub && !isLoading && (
            <Text fontSize="xs" color={subColor} mt={1}>{sub}</Text>
          )}
        </Box>
        <Flex
          w="48px" h="48px" borderRadius="lg"
          bg={iconBg} align="center" justify="center"
          color={iconColor} flexShrink={0}
        >
          <Icon as={icon} boxSize={5} />
        </Flex>
      </Flex>
    </Box>
  );
}

interface ChartCardProps {
  title:      string;
  isLoading?: boolean;
  children:   React.ReactNode;
  minH?:      string;
}

function ChartCard({ title, isLoading, children, minH = "290px" }: ChartCardProps) {
  const bg        = useColorModeValue("white", "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const labelColor = useColorModeValue("gray.700", "gray.200");

  return (
    <Box bg={bg} p={5} borderRadius="xl" boxShadow="sm"
      borderWidth="1px" borderColor={border} minH={minH}
    >
      <Text fontSize="sm" fontWeight="semibold" mb={4} color={labelColor}>
        {title}
      </Text>
      {isLoading
        ? <Stack spacing={3}>
            <Skeleton h="20px" />
            <Skeleton h="20px" w="80%" />
            <Skeleton h="150px" borderRadius="md" />
          </Stack>
        : children
      }
    </Box>
  );
}

interface SmallStatProps {
  label:      string;
  value:      string;
  icon:       typeof FiFile;
  isLoading?: boolean;
}

function SmallStat({ label, value, icon, isLoading }: SmallStatProps) {
  const bg        = useColorModeValue("white", "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const iconBg    = useColorModeValue("purple.50", "purple.900");
  const iconColor = useColorModeValue("purple.600", "purple.300");
  const subColor  = useColorModeValue("gray.500", "gray.400");

  return (
    <Box bg={bg} p={4} borderRadius="xl" boxShadow="sm"
      borderWidth="1px" borderColor={border}
      transition="box-shadow 0.2s" _hover={{ boxShadow: "md" }}
    >
      <HStack spacing={3}>
        <Flex w="40px" h="40px" borderRadius="lg"
          bg={iconBg} align="center" justify="center"
          color={iconColor} flexShrink={0}
        >
          <Icon as={icon} boxSize={4} />
        </Flex>
        <Box>
          <Text fontSize="xs" color={subColor} fontWeight="medium">{label}</Text>
          {isLoading
            ? <Skeleton h="20px" w="80px" mt={1} />
            : <Text fontSize="lg" fontWeight="bold">{value}</Text>
          }
        </Box>
      </HStack>
    </Box>
  );
}

/** Inline percentage label on pie slices. */
function PieLabel({
  cx, cy, midAngle, innerRadius, outerRadius, percent,
}: {
  cx: number; cy: number; midAngle: number;
  innerRadius: number; outerRadius: number; percent: number;
}) {
  if (percent < 0.05) return null;
  const RAD    = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
  const x      = cx + radius * Math.cos(-midAngle * RAD);
  const y      = cy + radius * Math.sin(-midAngle * RAD);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle"
      dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData]       = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const headingColor = useColorModeValue("gray.800", "white");
  const subColor     = useColorModeValue("gray.500", "gray.400");
  const tickColor    = useColorModeValue("#6b7280", "#9ca3af");
  const gridColor    = useColorModeValue("#f3f4f6", "#374151");
  const errBg        = useColorModeValue("red.50", "red.900");
  const errBorder    = useColorModeValue("red.200", "red.700");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await documentsService.getAnalytics();
      setData(result);
    } catch {
      setError("Failed to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  // ── Chart data derivations ────────────────────────────────────────────────

  const uploadTrend = (data?.uploads_last_30_days ?? []).map((d) => ({
    date:  formatDate(d.date),
    count: d.count,
  }));

  const typeData          = data ? dictToChartData(data.by_type)           : [];
  const lifecycleData     = data ? dictToChartData(data.by_lifecycle)      : [];
  const formatData        = data ? dictToChartData(data.by_format)         : [];
  const workflowStatusData = data ? dictToChartData(data.by_workflow_status) : [];

  const confRate    = data?.high_confidence_rate ?? 0;
  const confColor   = confidenceColor(confRate);
  const totalActive = data?.by_lifecycle?.["active"] ?? 0;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Stack spacing={6}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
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
            <Button
              size="sm" leftIcon={<Icon as={FiRefreshCw} />}
              onClick={fetchData} isLoading={loading}
              variant="outline" colorScheme="purple"
            >
              Refresh
            </Button>
          </Tooltip>
        </HStack>
      </Flex>

      {error && (
        <Box p={4} bg={errBg} borderRadius="md"
          borderWidth="1px" borderColor={errBorder}>
          <Text color="red.600" fontSize="sm">{error}</Text>
        </Box>
      )}

      {/* ── Row 1: KPI cards ───────────────────────────────────────────────── */}
      <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
        <KpiCard
          label="Total Documents"
          value={(data?.total_documents ?? 0).toLocaleString()}
          icon={FiFile}
          sub={`${(data?.uploads_this_month ?? 0).toLocaleString()} uploads this month`}
          isLoading={loading}
        />
        <KpiCard
          label="Active Documents"
          value={totalActive.toLocaleString()}
          icon={FiActivity}
          sub={`${(data?.uploads_this_week ?? 0).toLocaleString()} uploaded this week`}
          isLoading={loading}
        />
        <KpiCard
          label="AI Confidence Rate"
          value={`${confRate.toFixed(1)}%`}
          icon={FiZap}
          sub={`Avg score: ${((data?.avg_confidence ?? 0) * 100).toFixed(1)}%`}
          valueColor={confColor}
          isLoading={loading}
        />
        <KpiCard
          label="Total Storage"
          value={formatBytes(data?.total_size_bytes ?? 0)}
          icon={FiHardDrive}
          sub={`Avg: ${formatBytes(data?.average_size_bytes ?? 0)} / doc`}
          isLoading={loading}
        />
      </SimpleGrid>

      {/* ── Row 2: Upload trend + Document types ──────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>

        <ChartCard title="Upload Activity — Last 30 Days" isLoading={loading}>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={uploadTrend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="uploadGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={PRIMARY} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={PRIMARY} stopOpacity={0}   />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }}
                interval={4} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number) => [v, "Uploads"]} />
              <Area type="monotone" dataKey="count" stroke={PRIMARY}
                strokeWidth={2} fill="url(#uploadGrad)"
                dot={false} activeDot={{ r: 4, fill: PRIMARY }} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Document Types" isLoading={loading}>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={typeData} cx="50%" cy="50%" outerRadius={88}
                dataKey="value" labelLine={false}
                label={(props) => <PieLabel {...props} />}
              >
                {typeData.map((entry, i) => (
                  <Cell key={`type-${i}`} fill={entry.fill} />
                ))}
              </Pie>
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </SimpleGrid>

      {/* ── Row 3: Lifecycle + Format breakdown ───────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>

        <ChartCard title="Lifecycle Status Distribution" isLoading={loading}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={lifecycleData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {lifecycleData.map((entry, i) => (
                  <Cell key={`lc-${i}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Format Breakdown" isLoading={loading}>
          <ResponsiveContainer width="100%" height={230}>
            <RadialBarChart cx="50%" cy="50%"
              innerRadius="20%" outerRadius="90%"
              data={formatData} startAngle={90} endAngle={-270}
            >
              <RadialBar dataKey="value"
                background={{ fill: gridColor }}
                cornerRadius={4}
                label={{ position: "insideStart", fill: "#fff", fontSize: 10, fontWeight: 600 }}
              >
                {formatData.map((entry, i) => (
                  <Cell key={`fmt-${i}`} fill={entry.fill} />
                ))}
              </RadialBar>
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number, _n: string, p: { payload?: { name?: string } }) =>
                  [v, p.payload?.name ?? ""]} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }}
                formatter={(_val, entry) =>
                  (entry as { payload?: { name?: string } }).payload?.name ?? _val} />
            </RadialBarChart>
          </ResponsiveContainer>
        </ChartCard>
      </SimpleGrid>

      {/* ── Row 4: Version + user stat cards ──────────────────────────────── */}
      <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
        <SmallStat
          label="Total Versions"
          value={(data?.total_versions ?? 0).toLocaleString()}
          icon={FiGitBranch}
          isLoading={loading}
        />
        <SmallStat
          label="Multi-version Documents"
          value={(data?.documents_with_multiple_versions ?? 0).toLocaleString()}
          icon={FiTrendingUp}
          isLoading={loading}
        />
        <SmallStat
          label="Active Users (7 days)"
          value={(data?.active_users_last_7_days ?? 0).toLocaleString()}
          icon={FiUsers}
          isLoading={loading}
        />
      </SimpleGrid>

      {/* ── Row 5: Workflow stats ──────────────────────────────────────────── */}
      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>

        <ChartCard title="Workflow Instances by Status" isLoading={loading}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={workflowStatusData}
              margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: tickColor }}
                tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {workflowStatusData.map((entry, i) => (
                  <Cell key={`wf-${i}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Workflow KPI mini-cards */}
        <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4} alignContent="start">
          <SmallStat
            label="Total Workflows"
            value={(data?.total_workflows ?? 0).toLocaleString()}
            icon={FiActivity}
            isLoading={loading}
          />
          <SmallStat
            label="Completed This Month"
            value={(data?.workflows_completed_this_month ?? 0).toLocaleString()}
            icon={FiCheckCircle}
            isLoading={loading}
          />
          <SmallStat
            label="Avg Completion Time"
            value={`${(data?.avg_completion_time_hours ?? 0).toFixed(1)} h`}
            icon={FiClock}
            isLoading={loading}
          />
          <SmallStat
            label="Total Users"
            value={(data?.total_users ?? 0).toLocaleString()}
            icon={FiUsers}
            isLoading={loading}
          />
        </SimpleGrid>
      </SimpleGrid>

      {/* ── Language grid (only shown when data present) ───────────────────── */}
      {!loading && (data?.by_language?.length ?? 0) > 0 && (
        <ChartCard title="Documents by Language" minH="auto">
          <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 6 }} spacing={3}>
            {(data?.by_language ?? []).slice(0, 12).map((lang) => (
              <Box key={lang.code} p={3} borderRadius="lg"
                bg={useColorModeValue("gray.50", "gray.700")} textAlign="center"
              >
                <Text fontSize="lg" fontWeight="bold" color={PRIMARY}>
                  {lang.count.toLocaleString()}
                </Text>
                <Text fontSize="xs" color={subColor} noOfLines={1}>
                  {lang.name ?? lang.code}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
        </ChartCard>
      )}

    </Stack>
  );
}