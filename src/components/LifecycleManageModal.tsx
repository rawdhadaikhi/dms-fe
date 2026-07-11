import { useEffect, useState } from "react";
import {
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalCloseButton,
  ModalBody, ModalFooter, Button, Select, Input, VStack, HStack,
  Text, Divider, useToast, useColorModeValue, Box, Icon, Badge,
  Spinner, Alert, AlertIcon, Tooltip,
} from "@chakra-ui/react";
import { FiSave, FiExternalLink, FiCpu, FiCalendar, FiAlertCircle, FiRefreshCw } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../services/api.services";
import { documentLifecycleService } from "../services/notification.service";
import { LifecycleStepper } from "./LifecycleStepper";
import type { AiStatus } from "./LifecycleStepper";
import type { LifecycleStatus } from "../types/notifications";

// ── Types ─────────────────────────────────────────────────────────────────────

interface AiDates {
  suggested_status:  LifecycleStatus;
  reference_date:    string | null;
  reference_type:    string | null;
  reason:            string;
  extraction_status: "done" | "processing" | "failed" | null;
  attempts:          number;
  override:          boolean;
  dates:             AiDateEntry[];
}

interface AiDateEntry {
  type:          string;
  raw_date:      string;
  context:       string;
  parse_success: boolean;
}

// Only color scheme lives in a static map now — labels are resolved via t() at render time
const statusScheme: Record<LifecycleStatus, string> = {
  draft:    "gray",
  active:   "green",
  archived: "purple",
  expired:  "red",
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface LifecycleManageModalProps {
  isOpen:          boolean;
  onClose:         () => void;
  documentId:      string | null;
  docName:         string;
  currentStatus:   LifecycleStatus;
  currentDeadline: string | null;
  aiStatus?:       AiStatus;
  onUpdated:       () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function LifecycleManageModal({
  isOpen, onClose, documentId, docName,
  currentStatus, currentDeadline,
  aiStatus = "uploaded",
  onUpdated,
}: LifecycleManageModalProps) {
  const { t }    = useTranslation();
  const toast    = useToast();
  const navigate = useNavigate();
  const muted    = useColorModeValue("gray.500",   "gray.400");
  const aiBg     = useColorModeValue("purple.50",  "purple.900");
  const aiBorder = useColorModeValue("purple.200", "purple.700");
  const aiText   = useColorModeValue("purple.700", "purple.200");

  // Status labels reuse the same keys as WorkflowsPage's status badges
  const statusLabel = (s: LifecycleStatus) => t(`workflows.status.${s}`);
  // Date-type labels fall back to "Date" (workflows.manageModal.dateTypes.other) for unknown types
  const typeLabel = (type: string) =>
    t(`workflows.manageModal.dateTypes.${type}`, t("workflows.manageModal.dateTypes.other"));

  // ── Form state ────────────────────────────────────────────────────────────
  const [newStatus,     setNewStatus]     = useState<LifecycleStatus>(currentStatus);
  const [deadlineInput, setDeadlineInput] = useState(
    currentDeadline ? currentDeadline.slice(0, 10) : ""
  );
  const [saving, setSaving] = useState(false);

  const [initialStatus,   setInitialStatus]   = useState<LifecycleStatus>(currentStatus);
  const [initialDeadline, setInitialDeadline] = useState(
    currentDeadline ? currentDeadline.slice(0, 10) : ""
  );

  // ── AI dates state ────────────────────────────────────────────────────────
  const [aiDates,   setAiDates]   = useState<AiDates | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError,   setAiError]   = useState<string | null>(null);
  const [rerunning, setRerunning] = useState(false);

  // ── Sync form when modal opens ────────────────────────────────────────────
  useEffect(() => {
    const deadlineDay = currentDeadline ? currentDeadline.slice(0, 10) : "";
    setNewStatus(currentStatus);
    setDeadlineInput(deadlineDay);
    setInitialStatus(currentStatus);
    setInitialDeadline(deadlineDay);
    setAiDates(null);
    setAiError(null);
  }, [currentStatus, currentDeadline, documentId, isOpen]);

  useEffect(() => {
    if (!isOpen || !documentId) return;
    void fetchAiDates(documentId);
  }, [isOpen, documentId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!documentId) return null;

  // ── Helpers ───────────────────────────────────────────────────────────────

  const fetchAiDates = async (docId: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const { data } = await api.get<any>(`/dates/${docId}`);
      const lifecycle = data.lifecycle ?? {};
      setAiDates({
        suggested_status:  lifecycle.suggested_status  ?? "draft",
        reference_date:    lifecycle.reference_date    ?? null,
        reference_type:    lifecycle.reference_type    ?? null,
        reason:            lifecycle.reason            ?? "",
        extraction_status: lifecycle.extraction_status ?? "done",
        attempts:          lifecycle.attempts          ?? 1,
        override:          lifecycle.override          ?? false,
        dates:             data.dates                  ?? [],
      });
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setAiDates(null); // not extracted yet — normal, show Extract button
      } else {
        setAiError(t("workflows.manageModal.aiSuggestion.loadError"));
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleRunExtraction = async () => {
    if (!documentId) return;
    setRerunning(true);
    setAiError(null);
    try {
      await api.post(`/dates/${documentId}/extract`);
      await fetchAiDates(documentId);
      toast({ title: t("workflows.manageModal.aiSuggestion.extractSuccess"), status: "success", duration: 2000 });
    } catch {
      setAiError(t("workflows.manageModal.aiSuggestion.extractError"));
    } finally {
      setRerunning(false);
    }
  };

  const handleAcceptAi = () => {
    if (!aiDates) return;
    setNewStatus(aiDates.suggested_status);
    if (aiDates.reference_date) {
      setDeadlineInput(aiDates.reference_date.slice(0, 10));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // 1. Update lifecycle status if changed
      if (statusChanged) {
        await documentLifecycleService.setLifecycle(documentId, {
          lifecycle_status: newStatus,
        });
      }

      // 2. Update deadline if changed
      if (deadlineChanged) {
        const iso = deadlineInput ? new Date(deadlineInput).toISOString() : null;
        await documentLifecycleService.setDeadline(documentId, iso);
        if (deadlineInput && newStatus === "draft" && currentStatus === "draft") {
          await documentLifecycleService.setLifecycle(documentId, {
            lifecycle_status: "active",
          });
          setNewStatus("active");
        }
      }

      if (aiDates) {
        try {
          await api.patch(`/dates/${documentId}/override`, {
            suggested_status: newStatus,
            reference_date:   deadlineInput ? new Date(deadlineInput).toISOString() : null,
            reference_type:   aiDates.reference_type,
          });
        } catch {
        }
      }

      toast({ title: t("workflows.manageModal.updateSuccess"), status: "success", duration: 2000 });
      onUpdated();
      onClose();
    } catch (err: any) {
      const detail = err?.response?.data?.detail ?? t("workflows.manageModal.updateError");
      toast({ title: detail, status: "error", duration: 3000 });
    } finally {
      setSaving(false);
    }
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const statusChanged   = newStatus !== initialStatus;
  const deadlineChanged = deadlineInput !== initialDeadline;
  const hasChanges      = statusChanged || deadlineChanged;

  const aiIsProcessing = aiDates?.extraction_status === "processing";
  const aiIsFailed     = aiDates?.extraction_status === "failed";
  const aiHasDates     = aiDates && aiDates.dates.length > 0;

  const aiSuggestionMatchesForm =
    !!aiDates &&
    newStatus === aiDates.suggested_status &&
    deadlineInput === (aiDates.reference_date?.slice(0, 10) ?? "");

  const aiSuggestionMatchesCurrent =
    !!aiDates &&
    aiDates.suggested_status === initialStatus &&
    (aiDates.reference_date?.slice(0, 10) ?? "") === initialDeadline;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" isCentered scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader pb={1}>
          <Text noOfLines={1}>{docName}</Text>
          <Text fontSize="xs" color={muted} fontWeight="normal" mt={1}>
            {t("workflows.manageModal.subtitle")}
          </Text>
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <VStack align="stretch" spacing={5}>

            {/* <LifecycleStepper
              aiStatus={aiStatus}
              status={currentStatus}
              isHighConfidence={aiStatus === "analyzed"}
              deadline={currentDeadline}
            /> */}

            <Divider />

            {/* ── AI suggestion ─────────────────────────────────────────── */}
            <Box>
              <HStack justify="space-between" mb={3}>
                <HStack spacing={2}>
                  <Icon as={FiCpu} color="purple.400" boxSize={4} />
                  <Text fontSize="sm" fontWeight="semibold">{t("workflows.manageModal.aiSuggestion.title")}</Text>
                </HStack>

                {(!aiDates || aiIsFailed) && !aiLoading && (
                  <Tooltip label={t("workflows.manageModal.aiSuggestion.runTooltip")} fontSize="xs">
                    <Button
                      size="xs" variant="outline" colorScheme="purple"
                      leftIcon={<Icon as={FiRefreshCw} />}
                      isLoading={rerunning}
                      onClick={handleRunExtraction}
                    >
                      {aiIsFailed
                        ? t("workflows.manageModal.aiSuggestion.retryBtn")
                        : t("workflows.manageModal.aiSuggestion.extractBtn")}
                    </Button>
                  </Tooltip>
                )}
              </HStack>

              {aiLoading && (
                <HStack p={3} borderRadius="lg" border="1px solid"
                  borderColor={aiBorder} bg={aiBg} spacing={3}>
                  <Spinner size="sm" color="purple.400" />
                  <Text fontSize="sm" color={aiText}>{t("workflows.manageModal.aiSuggestion.loading")}</Text>
                </HStack>
              )}

              {!aiLoading && aiIsProcessing && (
                <HStack p={3} borderRadius="lg" border="1px solid"
                  borderColor={aiBorder} bg={aiBg} spacing={3}>
                  <Spinner size="sm" color="purple.400" />
                  <Box>
                    <Text fontSize="sm" color={aiText} fontWeight="medium">
                      {t("workflows.manageModal.aiSuggestion.processingTitle")}
                    </Text>
                    <Text fontSize="xs" color={muted}>
                      {t("workflows.manageModal.aiSuggestion.processingDesc")}
                    </Text>
                  </Box>
                </HStack>
              )}

              {aiError && (
                <Alert status="warning" borderRadius="lg" fontSize="sm">
                  <AlertIcon />{aiError}
                </Alert>
              )}

              {!aiLoading && aiIsFailed && !aiError && (
                <Alert status="warning" borderRadius="lg" fontSize="sm">
                  <AlertIcon />
                  {t("workflows.manageModal.aiSuggestion.failedAlert", { attempts: aiDates?.attempts })}
                </Alert>
              )}

              {!aiLoading && !aiDates && !aiError && (
                <Box p={3} borderRadius="lg" border="1px dashed"
                  borderColor={aiBorder} bg={aiBg}>
                  <HStack spacing={2}>
                    <Icon as={FiAlertCircle} color="purple.400" boxSize={4} />
                    <Box>
                      <Text fontSize="sm" color={aiText} fontWeight="medium">
                        {t("workflows.manageModal.aiSuggestion.noneYetTitle")}
                      </Text>
                      <Text fontSize="xs" color={muted}>
                        {t("workflows.manageModal.aiSuggestion.noneYetDesc")}
                      </Text>
                    </Box>
                  </HStack>
                </Box>
              )}

              {!aiLoading && aiDates && !aiIsProcessing && !aiIsFailed && !aiHasDates && (
                <Box p={3} borderRadius="lg" border="1px solid"
                  borderColor={aiBorder} bg={aiBg}>
                  <HStack spacing={2}>
                    <Icon as={FiAlertCircle} color="purple.400" boxSize={4} />
                    <Box>
                      <Text fontSize="sm" color={aiText} fontWeight="medium">
                        {t("workflows.manageModal.aiSuggestion.noDatesTitle")}
                      </Text>
                      <Text fontSize="xs" color={muted}>{aiDates.reason}</Text>
                    </Box>
                  </HStack>
                </Box>
              )}

              {!aiLoading && aiHasDates && !aiIsProcessing && (
                <Box p={4} borderRadius="lg" border="1px solid"
                  borderColor={aiBorder} bg={aiBg}>
                  <VStack align="stretch" spacing={3}>

                    <HStack justify="space-between" align="flex-start" flexWrap="wrap" gap={2}>
                      <VStack align="flex-start" spacing={1}>
                        <Text fontSize="xs" color={muted} textTransform="uppercase" fontWeight="medium">
                          {t("workflows.manageModal.aiSuggestion.suggestedStatus")}
                        </Text>
                        <Badge
                          colorScheme={statusScheme[aiDates!.suggested_status]}
                          borderRadius="full" px={3} py={1} fontSize="xs"
                        >
                          {statusLabel(aiDates!.suggested_status)}
                        </Badge>
                      </VStack>

                      {aiDates!.reference_date && (
                        <VStack align="flex-start" spacing={1}>
                          <Text fontSize="xs" color={muted} textTransform="uppercase" fontWeight="medium">
                            {typeLabel(aiDates!.reference_type ?? "other")}
                          </Text>
                          <HStack spacing={1}>
                            <Icon as={FiCalendar} boxSize={3} color={aiText} />
                            <Text fontSize="sm" color={aiText} fontWeight="semibold">
                              {new Date(aiDates!.reference_date).toLocaleDateString(undefined, {
                                day: "2-digit", month: "long", year: "numeric",
                              })}
                            </Text>
                          </HStack>
                        </VStack>
                      )}
                    </HStack>

                    <Text fontSize="xs" color={muted} fontStyle="italic">
                      {aiDates!.reason}
                    </Text>
                    {!aiDates!.dates.some(d =>
                      ["expiration_date", "deadline", "renewal_date"].includes(d.type)
                    ) && (
                      <Alert status="info" borderRadius="md" fontSize="xs" py={2}>
                        <AlertIcon boxSize={3} />
                        {t("workflows.manageModal.aiSuggestion.noDeadlineFound")}
                      </Alert>
                    )}

                    {aiDates!.dates.length > 1 && (
                      <Box>
                        <Text fontSize="xs" color={muted} mb={1} fontWeight="medium">
                          {t("workflows.manageModal.aiSuggestion.allDatesFound", { count: aiDates!.dates.length })}
                        </Text>
                        <VStack align="stretch" spacing={1}>
                          {aiDates!.dates.map((d, i) => (
                            <HStack key={i} spacing={2} flexWrap="wrap">
                              <Badge variant="subtle" colorScheme="purple" fontSize="9px">
                                {typeLabel(d.type)}
                              </Badge>
                              <Text fontSize="xs" fontWeight="medium">{d.raw_date}</Text>
                              <Text fontSize="xs" color={muted}>— {d.context}</Text>
                            </HStack>
                          ))}
                        </VStack>
                      </Box>
                    )}

                    {!aiSuggestionMatchesForm && !aiSuggestionMatchesCurrent && (
                      <Button size="sm" colorScheme="purple" variant="outline"
                        onClick={handleAcceptAi} leftIcon={<Icon as={FiCpu} />}>
                        {t("workflows.manageModal.aiSuggestion.applyBtn")}
                      </Button>
                    )}

                    {aiSuggestionMatchesForm && !aiSuggestionMatchesCurrent && (
                      <Text fontSize="xs" color="purple.500" fontWeight="medium">
                        {t("workflows.manageModal.aiSuggestion.appliedNote")}
                      </Text>
                    )}

                    {aiSuggestionMatchesCurrent && (
                      <Text fontSize="xs" color="green.500" fontWeight="medium">
                        {t("workflows.manageModal.aiSuggestion.matchesNote")}
                      </Text>
                    )}

                  </VStack>
                </Box>
              )}
            </Box>

            <Divider />

            {/* ── Manual override ──────────────────────────────────────── */}
            <Box>
              <Text fontSize="xs" fontWeight="medium" color={muted} mb={3}
                textTransform="uppercase">
                {t("workflows.manageModal.manualOverride.title")}
              </Text>
              <VStack align="stretch" spacing={4}>
                <Box>
                  <Text fontSize="xs" color={muted} mb={1}>{t("workflows.manageModal.manualOverride.statusLabel")}</Text>
                  <Select size="sm" value={newStatus}
                    onChange={e => setNewStatus(e.target.value as LifecycleStatus)}>
                    {(["draft", "active", "archived", "expired"] as LifecycleStatus[]).map(s => (
                      <option key={s} value={s}>{statusLabel(s)}</option>
                    ))}
                  </Select>
                </Box>

                <Box>
                  <Text fontSize="xs" color={muted} mb={1}>{t("workflows.manageModal.manualOverride.deadlineLabel")}</Text>
                  <HStack>
                    <Input
                      type="date" size="sm" value={deadlineInput}
                      onChange={e => setDeadlineInput(e.target.value)}
                    />
                    {deadlineInput && (
                      <Button size="sm" variant="ghost" colorScheme="red"
                        onClick={() => setDeadlineInput("")}>
                        {t("workflows.manageModal.manualOverride.clearBtn")}
                      </Button>
                    )}
                  </HStack>
                  {/* FIX A hint: tell user what will happen */}
                  {deadlineInput && currentStatus === "draft" && newStatus === "draft" && (
                    <Text fontSize="xs" color="blue.500" mt={1}>
                      {t("workflows.manageModal.manualOverride.autoActivateHint")}
                    </Text>
                  )}
                </Box>
              </VStack>
            </Box>

          </VStack>
        </ModalBody>

        <ModalFooter gap={2}>
          <Button size="sm" variant="outline" colorScheme="cyan"
            leftIcon={<Icon as={FiExternalLink} />}
            onClick={() => { onClose(); navigate(`/documents/${documentId}`); }}>
            {t("workflows.manageModal.openDocument")}
          </Button>
          <Box flex={1} />
          <Button variant="ghost" size="sm" onClick={onClose}>{t("workflows.manageModal.cancel")}</Button>
          <Button
            size="sm" colorScheme="brand"
            leftIcon={<Icon as={FiSave} />}
            isLoading={saving}
            isDisabled={!hasChanges}
            onClick={handleSave}
          >
            {t("workflows.manageModal.save")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}