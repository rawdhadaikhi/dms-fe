// src/pages/WorkflowDetail.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box, Button, Container, Flex, Heading, HStack,
  Icon, Spinner, Text, Textarea, VStack, Badge,
  useColorModeValue, useToast, useDisclosure,
  AlertDialog, AlertDialogBody, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay,
  Divider, Avatar,
} from "@chakra-ui/react";
import { ArrowBackIcon, CheckIcon, CloseIcon, TimeIcon } from "@chakra-ui/icons";
import { FiUser, FiCalendar, FiAlertCircle } from "react-icons/fi";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { workflowInstancesService } from "../services/workflow.service";
import { extractErrorMessage } from "../services/api.services";
import { useAuth } from "../context/AuthContext";
import type { WorkflowInstance, WorkflowStep, StepAction } from "../types/workflow";

// ── Helpers ───────────────────────────────────────────────────────────────────
const statusScheme: Record<string, string> = {
  in_progress: "orange", completed: "green",
  rejected: "red",       cancelled: "gray",
};

const stepScheme: Record<string, string> = {
  pending: "gray", in_progress: "orange",
  approved: "green", rejected: "red",
};

function fmtDate(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleDateString(undefined, {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function fmtDateTime(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleString(undefined, {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ── Pipeline visualization ────────────────────────────────────────────────────
function Pipeline({ steps, current }: {
  steps: WorkflowStep[]; current: number;
}) {
  const { t }      = useTranslation();
  const connectorBg = useColorModeValue("gray.200", "gray.600");
  const doneLine    = useColorModeValue("green.300", "green.500");

  return (
    <Flex align="flex-start" overflowX="auto" pb={2}>
      {steps.map((step, i) => {
        const isDone   = step.status === "approved";
        const isActive = step.status === "in_progress";
        const isRej    = step.status === "rejected";
        const isPend   = step.status === "pending";

        const circleBg =
          isDone ? "green.400" : isActive ? "orange.400" :
          isRej  ? "red.400"  : "gray.300";
        const circleColor = isPend ? "gray.500" : "white";

        return (
          <Flex key={i} align="flex-start" flex={1} minW="90px">
            <Flex direction="column" align="center" flex={1}>
              {/* Circle */}
              <Flex
                w="36px" h="36px" borderRadius="full"
                bg={circleBg} color={circleColor}
                align="center" justify="center" flexShrink={0}
                border={isActive ? "2px solid" : "none"}
                borderColor="orange.500"
                fontSize="sm" fontWeight="bold"
                zIndex={1}
              >
                {isDone ? <CheckIcon boxSize={3} /> :
                 isRej  ? <CloseIcon boxSize={3} /> :
                 <Text fontSize="xs">{i + 1}</Text>}
              </Flex>
              {/* Label */}
              <Text
                fontSize="10px" mt={2} textAlign="center"
                fontWeight={isActive ? "semibold" : "normal"}
                color={isPend ? "gray.400" : "inherit"}
                noOfLines={2} maxW="80px"
              >
                {step.name}
              </Text>
              <Badge
                mt={1} fontSize="9px"
                colorScheme={stepScheme[step.status]}
                borderRadius="full"
              >
                {t(`workflows.stepStatus.${step.status}`)}
              </Badge>
              {step.action_at && (
                <Text fontSize="9px" color="gray.400" mt={0.5}>
                  {fmtDate(step.action_at)}
                </Text>
              )}
            </Flex>

            {/* Connector line (not after last step) */}
            {i < steps.length - 1 && (
              <Box
                h="2px" flex={1} mt="17px"
                bg={i < current ? doneLine : connectorBg}
              />
            )}
          </Flex>
        );
      })}
    </Flex>
  );
}

// ── Active step action panel ──────────────────────────────────────────────────
function ActionPanel({ step, stepIndex, workflowId, onDone }: {
  step: WorkflowStep;
  stepIndex: number;
  workflowId: string;
  onDone: () => void;
}) {
  const { t }      = useTranslation();
  const { userId } = useAuth();
  const toast      = useToast();
  const bg         = useColorModeValue("white",    "gray.800");
  const border     = useColorModeValue("orange.300","orange.500");
  const [comment,  setComment]  = useState("");
  const [loading,  setLoading]  = useState<StepAction | null>(null);

  const isAssigned = step.assignee_id === userId;

  const submit = async (action: StepAction) => {
    setLoading(action);
    try {
      await workflowInstancesService.action(workflowId, { action, comment: comment || undefined });
      toast({
        title: t("workflows.detail.actionSuccess"),
        status: "success", duration: 2000,
      });
      onDone();
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("workflows.detail.actionFailed")),
        status: "error", duration: 3000,
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <Box
      bg={bg} border="1px solid" borderColor={border}
      borderRadius="xl" p={4}
      borderLeftWidth="4px"
    >
      <HStack mb={3} justify="space-between">
        <HStack>
          <Icon as={TimeIcon} color="orange.400" />
          <Text fontWeight="semibold" fontSize="sm">
            {t("workflows.detail.currentStep")}: {step.name}
          </Text>
        </HStack>
        {!isAssigned && (
          <Badge colorScheme="gray" fontSize="xs">
            {t("workflows.detail.notAssigned")}
          </Badge>
        )}
      </HStack>

      {/* Meta grid */}
      <Flex wrap="wrap" gap={4} mb={4} fontSize="sm">
        <HStack>
          <Icon as={FiUser} color="gray.400" boxSize={4} />
          <Text color="gray.500">{t("workflows.detail.assignedTo")}:</Text>
          <Text fontWeight="medium">
            {step.assignee_id
              ? step.assignee_id.slice(-6)
              : t("workflows.detail.noAssignee")}
          </Text>
        </HStack>
        {step.due_date && (
          <HStack>
            <Icon as={FiCalendar} color="orange.400" boxSize={4} />
            <Text color="gray.500">{t("workflows.detail.dueDate")}:</Text>
            <Text fontWeight="medium" color="orange.500">
              {fmtDate(step.due_date)}
            </Text>
          </HStack>
        )}
      </Flex>

      <Textarea
        placeholder={t("workflows.detail.commentPlaceholder")}
        value={comment}
        onChange={e => setComment(e.target.value)}
        rows={2} resize="none" mb={3} fontSize="sm"
      />

      <HStack>
        <Button
          flex={1} size="sm" colorScheme="green"
          leftIcon={<CheckIcon />}
          isLoading={loading === "approve"}
          isDisabled={!!loading}
          onClick={() => submit("approve")}
        >
          {t("workflows.detail.approveBtn")}
        </Button>
        <Button
          flex={1} size="sm" colorScheme="red"
          leftIcon={<CloseIcon boxSize={2} />}
          isLoading={loading === "reject"}
          isDisabled={!!loading}
          onClick={() => submit("reject")}
        >
          {t("workflows.detail.rejectBtn")}
        </Button>
        <Button
          size="sm" variant="outline" fontSize="xs"
          isLoading={loading === "request_changes"}
          isDisabled={!!loading}
          onClick={() => submit("request_changes")}
        >
          {t("workflows.detail.requestChangesBtn")}
        </Button>
      </HStack>
    </Box>
  );
}

// ── Activity feed ─────────────────────────────────────────────────────────────
function ActivityFeed({ wf }: { wf: WorkflowInstance }) {
  const { t }      = useTranslation();
  const mutedColor = useColorModeValue("gray.500", "gray.400");

  const events = [
    ...wf.steps
      .filter(s => s.action_at)
      .map(s => ({
        at:      s.action_at!,
        label:   `${s.status === "approved" ? "✅" : "❌"} ${s.name}`,
        sub:     s.comment,
        initials: (s.action_by ?? "?").slice(-2).toUpperCase(),
        color:   s.status === "approved" ? "green" : "red",
      })),
    {
      at:      wf.started_at,
      label:   "Workflow started",
      sub:     wf.name,
      initials: wf.initiated_by.slice(-2).toUpperCase(),
      color:   "blue",
    },
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <VStack align="stretch" spacing={3}>
      <Text fontWeight="semibold" fontSize="sm" color="gray.500"
        textTransform="uppercase" letterSpacing="0.06em">
        {t("workflows.detail.activity")}
      </Text>
      {events.map((ev, i) => (
        <HStack key={i} align="flex-start" spacing={3}>
          <Avatar size="xs" name={ev.initials} bg={`${ev.color}.400`} color="white" />
          <Box>
            <Text fontSize="sm" fontWeight="medium">{ev.label}</Text>
            {ev.sub && (
              <Text fontSize="xs" color={mutedColor} noOfLines={2}>
                {ev.sub}
              </Text>
            )}
            <Text fontSize="xs" color={mutedColor}>{fmtDateTime(ev.at)}</Text>
          </Box>
        </HStack>
      ))}
    </VStack>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WorkflowDetailPage() {
  const { id }      = useParams<{ id: string }>();
  const navigate    = useNavigate();
  const { t }       = useTranslation();
  const { userId }  = useAuth();
  const toast       = useToast();
  const bg          = useColorModeValue("gray.50", "gray.900");
  const cardBg      = useColorModeValue("white",   "gray.800");
  const border      = useColorModeValue("gray.200","gray.700");

  const [wf,      setWf]      = useState<WorkflowInstance | null>(null);
  const [loading, setLoading] = useState(true);

  const cancelDisc = useDisclosure();
  const cancelRef  = useRef<HTMLButtonElement>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling,   setCancelling]   = useState(false);

  const fetchWf = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await workflowInstancesService.get(id);
      setWf(data);
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error", duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [id, t, toast]);

  useEffect(() => { void fetchWf(); }, [fetchWf]);

  const handleCancel = async () => {
    if (!id) return;
    setCancelling(true);
    try {
      await workflowInstancesService.cancel(id, cancelReason || undefined);
      toast({ title: t("workflows.detail.cancelSuccess"), status: "success" });
      cancelDisc.onClose();
      void fetchWf();
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error",
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return (
    <Flex minH="100vh" align="center" justify="center" gap={3}>
      <Spinner color="brand.400" />
      <Text color="gray.500">{t("common.loading")}</Text>
    </Flex>
  );

  if (!wf) return (
    <Flex minH="100vh" align="center" justify="center" direction="column" gap={4}>
      <Icon as={FiAlertCircle} boxSize={10} color="gray.300" />
      <Text color="gray.500">{t("errors.notFound")}</Text>
      <Button leftIcon={<ArrowBackIcon />} onClick={() => navigate("/workflows")}>
        {t("workflows.detail.back")}
      </Button>
    </Flex>
  );

  const activeStep = wf.steps[wf.current_step_index];
  const canAct     = wf.status === "in_progress";
  const canCancel  = wf.status === "in_progress" && wf.initiated_by === userId;

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="100%" px={{ base: 3, sm: 4, md: 6 }} py={{ base: 4, md: 6 }}>

        {/* Back + header */}
        <Button
          leftIcon={<ArrowBackIcon />} variant="ghost" size="sm"
          mb={4} onClick={() => navigate("/workflows")}
        >
          {t("workflows.detail.back")}
        </Button>

        <Flex align="flex-start" justify="space-between" mb={6} wrap="wrap" gap={3}>
          <Box>
            <Heading size="md" mb={1}>{wf.name}</Heading>
            <Text fontSize="sm" color="gray.500">
              {wf.document_name} · {t("workflows.card.startedOn", { date: fmtDate(wf.started_at) })}
            </Text>
          </Box>
          <HStack>
            <Badge
              colorScheme={statusScheme[wf.status]}
              borderRadius="full" px={3} py={1} fontSize="sm"
            >
              {t(`workflows.status.${wf.status}`)}
            </Badge>
            {canCancel && (
              <Button
                size="sm" variant="outline" colorScheme="red"
                onClick={cancelDisc.onOpen}
              >
                {t("workflows.detail.cancelWorkflow")}
              </Button>
            )}
          </HStack>
        </Flex>

        {/* Rejection reason */}
        {wf.rejection_reason && (
          <Box
            bg="red.50" border="1px solid" borderColor="red.200"
            borderRadius="lg" p={3} mb={4}
          >
            <HStack>
              <Icon as={FiAlertCircle} color="red.500" />
              <Text fontSize="sm" fontWeight="medium" color="red.700">
                {t("workflows.detail.rejectionReason")}: {wf.rejection_reason}
              </Text>
            </HStack>
          </Box>
        )}

        {/* Pipeline */}
        <Box bg={cardBg} border="1px solid" borderColor={border}
          borderRadius="xl" p={4} mb={4} shadow="sm">
          <Text fontSize="xs" fontWeight="600" color="gray.500"
            textTransform="uppercase" letterSpacing="0.07em" mb={4}>
            {t("workflows.detail.pipeline")}
          </Text>
          <Pipeline steps={wf.steps} current={wf.current_step_index} />
        </Box>

        {/* Action panel */}
        {canAct && activeStep && (
          <Box mb={4}>
            <ActionPanel
              step={activeStep}
              stepIndex={wf.current_step_index}
              workflowId={wf.id}
              onDone={fetchWf}
            />
          </Box>
        )}

        {/* Activity */}
        <Box bg={cardBg} border="1px solid" borderColor={border}
          borderRadius="xl" p={4} shadow="sm">
          <ActivityFeed wf={wf} />
        </Box>

      </Container>

      {/* Cancel dialog */}
      <AlertDialog
        isOpen={cancelDisc.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={cancelDisc.onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>{t("workflows.detail.cancelWorkflow")}</AlertDialogHeader>
            <AlertDialogBody>
              <Text mb={3}>{t("workflows.detail.cancelConfirm")}</Text>
              <Textarea
                placeholder={t("workflows.detail.cancelReason")}
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                rows={2} resize="none" fontSize="sm"
              />
            </AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelRef} onClick={cancelDisc.onClose}>
                {t("common.cancel")}
              </Button>
              <Button
                colorScheme="red" isLoading={cancelling}
                onClick={handleCancel}
              >
                {t("workflows.detail.cancelWorkflow")}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}