// src/pages/Workflows.tsx
import { useCallback, useEffect, useState } from "react";
import {
  Box, Button, Container, Flex, Heading, HStack,
  Icon, SimpleGrid, Spinner, Text, Badge,
  useColorModeValue, useToast, VStack,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiGitMerge, FiCheckCircle, FiClock, FiList } from "react-icons/fi";
import { workflowInstancesService } from "../services/workflow.service";
import { extractErrorMessage } from "../services/api.services";
import type { WorkflowSummary } from "../types/workflow";

// ── Status colour map ─────────────────────────────────────────────────────────
const statusScheme: Record<string, string> = {
  in_progress: "orange",
  completed:   "green",
  rejected:    "red",
  cancelled:   "gray",
};

// ── Mini pipeline bar ─────────────────────────────────────────────────────────
function PipelineBar({ total, current, status }: {
  total: number; current: number; status: string;
}) {
  const doneBg    = useColorModeValue("green.400",  "green.300");
  const activeBg  = useColorModeValue("orange.400", "orange.300");
  const pendingBg = useColorModeValue("gray.200",   "gray.600");
  const rejBg     = useColorModeValue("red.400",    "red.300");

  return (
    <HStack spacing={1}>
      {Array.from({ length: total }).map((_, i) => {
        let bg = pendingBg;
        if (status === "rejected" && i === current) bg = rejBg;
        else if (i < current) bg = doneBg;
        else if (i === current && status === "in_progress") bg = activeBg;
        return (
          <Box
            key={i}
            h="6px"
            flex={1}
            borderRadius="full"
            bg={bg}
          />
        );
      })}
    </HStack>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, color }: {
  label: string; value: number; color: string;
}) {
  const bg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  return (
    <Box bg={bg} border="1px solid" borderColor={border}
      borderRadius="xl" p={4} shadow="sm">
      <Text fontSize="xs" color="gray.500" mb={1}>{label}</Text>
      <Text fontSize="2xl" fontWeight="bold" color={color}>{value}</Text>
    </Box>
  );
}

// ── Workflow card ─────────────────────────────────────────────────────────────
function WorkflowCard({ wf }: { wf: WorkflowSummary }) {
  const navigate  = useNavigate();
  const { t }     = useTranslation();
  const bg        = useColorModeValue("white",    "gray.800");
  const border    = useColorModeValue("gray.200", "gray.700");
  const mutedColor = useColorModeValue("gray.500", "gray.400");

  const fmtDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString() : null;

  return (
    <Box
      bg={bg} border="1px solid" borderColor={border}
      borderRadius="xl" p={4} shadow="sm"
      cursor="pointer" _hover={{ borderColor: "brand.400", shadow: "md" }}
      transition="all 0.15s"
      onClick={() => navigate(`/workflows/${wf.id}`)}
    >
      {/* Header */}
      <Flex align="flex-start" justify="space-between" mb={2} gap={2}>
        <HStack spacing={2} minW={0}>
          <Icon as={FiGitMerge} color="brand.400" boxSize={4} flexShrink={0} />
          <Text fontWeight="semibold" noOfLines={1} fontSize="sm">
            {wf.name}
          </Text>
        </HStack>
        <Badge
          colorScheme={statusScheme[wf.status]}
          borderRadius="full" px={2} fontSize="xs" flexShrink={0}
        >
          {t(`workflows.status.${wf.status}`)}
        </Badge>
      </Flex>

      {/* Document name */}
      <Text fontSize="xs" color="gray.500" noOfLines={1} mb={3}>
        {wf.document_name}
      </Text>

      {/* Pipeline bar */}
      <PipelineBar
        total={wf.total_steps}
        current={wf.current_step_index}
        status={wf.status}
      />

      {/* Footer */}
      <Flex justify="space-between" align="center" mt={3}>
        <Text fontSize="xs" color={mutedColor}>
          {t("workflows.card.step", {
            current: wf.current_step_index + 1,
            total:   wf.total_steps,
          })}
          {wf.current_step_name && ` · ${wf.current_step_name}`}
        </Text>
        <HStack spacing={2}>
          {wf.overall_due_date && (
            <HStack spacing={1}>
              <Icon as={FiClock} boxSize={3} color="orange.400" />
              <Text fontSize="xs" color="orange.400" fontWeight="medium">
                {fmtDate(wf.overall_due_date)}
              </Text>
            </HStack>
          )}
          <Text fontSize="xs" color={mutedColor}>
            {fmtDate(wf.started_at)}
          </Text>
        </HStack>
      </Flex>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WorkflowsPage() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const toast    = useToast();
  const bg       = useColorModeValue("gray.50", "gray.900");

  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [loading,   setLoading]   = useState(true);

  const fetchWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workflowInstancesService.listMine({ limit: 50 });
      setWorkflows(res.items);
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error", duration: 3000, isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => { void fetchWorkflows(); }, [fetchWorkflows]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  const stats = {
    total:     workflows.length,
    pending:   workflows.filter(w => w.status === "in_progress").length,
    completed: workflows.filter(w => w.status === "completed").length,
    rejected:  workflows.filter(w => w.status === "rejected" || w.status === "cancelled").length,
  };

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="100%" px={{ base: 3, sm: 4, md: 6 }} py={{ base: 4, md: 6 }}>

        {/* Header */}
        <Flex align="center" justify="space-between" mb={6} wrap="wrap" gap={3}>
          <Box>
            <Heading size="md">{t("workflows.title")}</Heading>
            <Text fontSize="sm" color="gray.500" mt={1}>
              {t("workflows.subtitle")}
            </Text>
          </Box>
          <HStack>
            <Button
              leftIcon={<Icon as={FiList} />}
              size="sm" variant="outline"
              onClick={() => navigate("/workflows/templates")}
            >
              {t("templates.title")}
            </Button>
            <Button
              leftIcon={<Icon as={FiGitMerge} />}
              size="sm" colorScheme="brand"
              onClick={() => navigate("/workflows/templates")}
            >
              {t("workflows.startWorkflow")}
            </Button>
          </HStack>
        </Flex>

        {/* Stats */}
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3} mb={6}>
          <StatCard label={t("workflows.stats.total")}     value={stats.total}     color="gray.700" />
          <StatCard label={t("workflows.stats.pending")}   value={stats.pending}   color="orange.500" />
          <StatCard label={t("workflows.stats.completed")} value={stats.completed} color="green.500" />
          <StatCard label={t("workflows.stats.rejected")}  value={stats.rejected}  color="red.500" />
        </SimpleGrid>

        {/* Content */}
        {loading ? (
          <Flex justify="center" align="center" py={20} gap={3}>
            <Spinner color="brand.400" />
            <Text color="gray.500">{t("common.loading")}</Text>
          </Flex>
        ) : workflows.length === 0 ? (
          <VStack py={20} spacing={3}>
            <Icon as={FiGitMerge} boxSize={10} color="gray.300" />
            <Text fontWeight="semibold" color="gray.500">
              {t("workflows.noWorkflows")}
            </Text>
            <Text fontSize="sm" color="gray.400" textAlign="center" maxW="340px">
              {t("workflows.noWorkflowsDesc")}
            </Text>
            <Button
              mt={2} colorScheme="brand" size="sm"
              onClick={() => navigate("/workflows/templates")}
            >
              {t("workflows.startWorkflow")}
            </Button>
          </VStack>
        ) : (
          <>
            {/* In progress */}
            {stats.pending > 0 && (
              <Box mb={6}>
                <HStack mb={3}>
                  <Icon as={FiClock} color="orange.400" />
                  <Text fontWeight="semibold" fontSize="sm">
                    {t("workflows.stats.pending")} ({stats.pending})
                  </Text>
                </HStack>
                <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
                  {workflows
                    .filter(w => w.status === "in_progress")
                    .map(wf => <WorkflowCard key={wf.id} wf={wf} />)}
                </SimpleGrid>
              </Box>
            )}

            {/* Completed + rejected */}
            {(stats.completed > 0 || stats.rejected > 0) && (
              <Box>
                <HStack mb={3}>
                  <Icon as={FiCheckCircle} color="green.400" />
                  <Text fontWeight="semibold" fontSize="sm">
                    {t("workflows.status.completed")} / {t("workflows.status.rejected")}
                  </Text>
                </HStack>
                <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
                  {workflows
                    .filter(w => w.status !== "in_progress")
                    .map(wf => <WorkflowCard key={wf.id} wf={wf} />)}
                </SimpleGrid>
              </Box>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}