import { useEffect, useState } from "react";
import {
  Box,
  Heading,
  HStack,
  Stack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Badge,
  Text,
  Spinner,
  useColorModeValue,
  Flex,
  Button,
  IconButton,
} from "@chakra-ui/react";
import { ViewIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { logsService } from "../services/logs.services.ts";
import type { LogEntry } from "../types/api";
import { MultiSelectFilter, type FilterOption } from "../components/MultiSelectFilter";
import { LogDetailDrawer } from "../components/LogDetailDrawer";

const statusColor: Record<string, string> = {
  success: "green",
  partial: "yellow",
  failed: "red",
};

export default function LogsPage() {
  const { t, i18n } = useTranslation();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [fStatus, setFStatus] = useState<FilterOption[]>([]);
  const [fAction, setFAction] = useState<FilterOption[]>([]);
  const [fFormat, setFFormat] = useState<FilterOption[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await logsService.list({ limit: 200 });
        setLogs(res.logs);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const fmt = (s: string) => new Date(s).toLocaleString(i18n.language);

  const uniq = (arr: (string | null | undefined)[]): string[] =>
    Array.from(new Set(arr.filter((v): v is string => Boolean(v))));

  const statusOptions: FilterOption[] = [
    { value: "success", label: t("logs.success") },
    { value: "partial", label: t("logs.partial") },
    { value: "failed", label: t("logs.failed") },
  ];
  const actionOptions: FilterOption[] = uniq(logs.map((l) => l.action)).map((v) => ({
    value: v,
    label: v,
  }));
  const formatOptions: FilterOption[] = uniq(logs.map((l) => l.fileFormat)).map((v) => ({
    value: v,
    label: v.toUpperCase(),
  }));

  const has = (opts: FilterOption[], v?: string | null) =>
    opts.length === 0 || (v != null && opts.some((o) => o.value === v));

  const filtered = logs.filter(
    (l) => has(fStatus, l.status) && has(fAction, l.action) && has(fFormat, l.fileFormat)
  );

  const anyFilter = fStatus.length + fAction.length + fFormat.length > 0;

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg">{t("logs.title")}</Heading>
        <Text color="gray.500">{t("logs.subtitle")}</Text>
      </Box>

      <Box bg={cardBg} p={{ base: 3, md: 5 }} borderRadius="xl" borderWidth="1px" borderColor={border}>
        <Flex wrap="wrap" gap={3} mb={4} align="end">
          <MultiSelectFilter
            label={t("filters.status")}
            options={statusOptions}
            value={fStatus}
            onChange={setFStatus}
          />
          <MultiSelectFilter
            label={t("logs.action")}
            options={actionOptions}
            value={fAction}
            onChange={setFAction}
          />
          <MultiSelectFilter
            label={t("filters.format")}
            options={formatOptions}
            value={fFormat}
            onChange={setFFormat}
          />
          {anyFilter && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFStatus([]);
                setFAction([]);
                setFFormat([]);
              }}
            >
              {t("filters.reset")}
            </Button>
          )}
        </Flex>

        {loading ? (
          <HStack justify="center" py={10}>
            <Spinner />
          </HStack>
        ) : filtered.length === 0 ? (
          <Text color="gray.500" textAlign="center" py={10}>
            {t("common.empty")}
          </Text>
        ) : (
          <TableContainer>
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th>{t("logs.timestamp")}</Th>
                  <Th>{t("logs.action")}</Th>
                  <Th>{t("logs.status")}</Th>
                  <Th display={{ base: "none", md: "table-cell" }}>{t("logs.filename")}</Th>
                  <Th display={{ base: "none", lg: "table-cell" }}>{t("logs.duration")}</Th>
                  <Th>{t("common.actions")}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {filtered.map((l) => (
                  <Tr key={l._id}>
                    <Td fontSize="xs" whiteSpace="nowrap">{fmt(l.timestamp)}</Td>
                    <Td>{l.action}</Td>
                    <Td>
                      <Badge colorScheme={statusColor[l.status] ?? "gray"}>{l.status}</Badge>
                    </Td>
                    <Td display={{ base: "none", md: "table-cell" }} maxW="200px" isTruncated>
                      {l.filename ?? "—"}
                    </Td>
                    <Td display={{ base: "none", lg: "table-cell" }}>
                      {l.totalDurationMs?.toFixed(0) ?? "—"}
                    </Td>
                    <Td>
                      <IconButton
                        aria-label={t("logs.details")}
                        title={t("logs.details")}
                        size="sm"
                        variant="ghost"
                        icon={<ViewIcon />}
                        onClick={() => {
                          setDetailId(l._id);
                          setDrawerOpen(true);
                        }}
                      />
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Box>

      <LogDetailDrawer
        logId={detailId}
        isOpen={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setDetailId(null);
        }}
      />
    </Stack>
  );
}
