import { useEffect, useState } from "react";
import {
  Box,
  SimpleGrid,
  Heading,
  Text,
  Stack,
  HStack,
  Badge,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  useColorModeValue,
  Button,
  Spinner,
} from "@chakra-ui/react";
import { FiFileText, FiUsers, FiGlobe, FiCpu } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { StatCard } from "../components/StatCard";
import { documentsService } from "../services/documents.services.ts";
import { usersService } from "../services/users.services.ts";
import { logsService } from "../services/logs.services.ts";
import type { DocumentSummary, LogEntry } from "../types/api";
import { useAuth } from "../context/AuthContext";

const statusColor: Record<string, string> = {
  analyzed: "green",
  to_verify: "yellow",
  failed: "red",
  processing: "blue",
  uploaded: "gray",
  success: "green",
  partial: "yellow",
};

export default function DashboardPage() {
  const { t } = useTranslation();
  const { email } = useAuth();
  const nav = useNavigate();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");

  const [totalDocs, setTotalDocs] = useState<number>(0);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [totalLogs, setTotalLogs] = useState<number>(0);
  const [recent, setRecent] = useState<DocumentSummary[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const results = await Promise.allSettled([
        documentsService.list(0, 5),
        usersService.list(0, 1),
        logsService.list({ limit: 5 }),
      ]);
      if (results[0].status === "fulfilled") {
        setTotalDocs(results[0].value.total);
        setRecent(results[0].value.documents);
      }
      if (results[1].status === "fulfilled") setTotalUsers(results[1].value.total);
      if (results[2].status === "fulfilled") {
        setTotalLogs(results[2].value.total);
        setLogs(results[2].value.logs);
      }
      setLoading(false);
    };
    void load();
  }, []);

  const languagesDetected = new Set(recent.map((d) => d.languageCode).filter(Boolean)).size;

  return (
    <Stack spacing={6}>
      <HStack justify="space-between" flexWrap="wrap" gap={3}>
        <Box>
          <Heading size="lg">{t("dashboard.title")}</Heading>
          <Text color="gray.500">
            {t("dashboard.welcome")}
            {email ? `, ${email}` : ""}
          </Text>
        </Box>
        <Button onClick={() => nav("/documents")}>{t("dashboard.uploadCta")}</Button>
      </HStack>

      {loading ? (
        <HStack justify="center" py={10}>
          <Spinner />
        </HStack>
      ) : (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
          <StatCard label={t("dashboard.statsDocuments")} value={totalDocs} icon={FiFileText} />
          <StatCard label={t("dashboard.statsUsers")} value={totalUsers} icon={FiUsers} accent="purple" />
          <StatCard label={t("dashboard.statsLanguages")} value={languagesDetected} icon={FiGlobe} accent="teal" />
          <StatCard label={t("dashboard.statsAiRuns")} value={totalLogs} icon={FiCpu} accent="pink" />
        </SimpleGrid>
      )}

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
        <Box bg={cardBg} p={5} borderRadius="xl" boxShadow="sm" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("documents.title")}
          </Heading>
          {recent.length === 0 ? (
            <Text color="gray.500">{t("documents.noDocuments")}</Text>
          ) : (
            <TableContainer>
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th>{t("documents.docName")}</Th>
                    <Th>{t("documents.type")}</Th>
                    <Th>{t("documents.status")}</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {recent.map((d) => (
                    <Tr key={d.id}>
                      <Td maxW="200px" isTruncated>
                        {d.docName}
                      </Td>
                      <Td>{d.type ?? "—"}</Td>
                      <Td>
                        <Badge colorScheme={statusColor[d.status] ?? "gray"}>{d.status}</Badge>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Box bg={cardBg} p={5} borderRadius="xl" boxShadow="sm" borderWidth="1px" borderColor={border}>
          <Heading size="sm" mb={4}>
            {t("dashboard.recentActivity")}
          </Heading>
          {logs.length === 0 ? (
            <Text color="gray.500">{t("common.empty")}</Text>
          ) : (
            <Stack spacing={3}>
              {logs.map((l) => (
                <HStack key={l._id} justify="space-between" p={2} borderRadius="md">
                  <Box>
                    <Text fontSize="sm" fontWeight="medium">
                      {l.action}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {new Date(l.timestamp).toLocaleString()} · {l.filename ?? "—"}
                    </Text>
                  </Box>
                  <Badge colorScheme={statusColor[l.status] ?? "gray"}>{l.status}</Badge>
                </HStack>
              ))}
            </Stack>
          )}
        </Box>
      </SimpleGrid>
    </Stack>
  );
}
