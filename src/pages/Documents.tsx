import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Heading,
  HStack,
  Stack,
  SimpleGrid,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Badge,
  Text,
  IconButton,
  useColorModeValue,
  useToast,
  Spinner,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  useDisclosure,
  Flex,
  Icon,
  Tooltip,
} from "@chakra-ui/react";
import { DeleteIcon, ViewIcon } from "@chakra-ui/icons";
import { FiUploadCloud, FiFile, FiList, FiGrid } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { documentsService, filterVisibleDocs, validateFileBeforeUpload } from "../services/documents.services.ts";
import type { DocumentSummary, DocumentUploadResponse, SimilarityMatch } from "../types/api";
import { extractErrorMessage } from "../services/api.services.ts";
import { MultiSelectFilter, type FilterOption } from "../components/MultiSelectFilter";
import { DocumentCard } from "../components/DocumentCard";
import { AIConfirmModal } from "../components/AIConfirmModal";
import { SimilarDocumentModal } from "../components/SimilarDocumentModal";
import type { AIExplanation } from "../types/ai";
import { useAuth } from "../context/AuthContext";

type ViewMode = "list" | "grid";
const VIEW_MODE_KEY = "idms.docs.viewMode";

const statusColor: Record<string, string> = {
  analyzed: "green",
  to_verify: "yellow",
  failed: "red",
  processing: "blue",
  uploaded: "gray",
};

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { isAdmin, userId } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const dropBg = useColorModeValue("gray.50", "gray.700");
  const dropBorder = useColorModeValue("gray.300", "gray.600");

  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [toDelete, setToDelete] = useState<DocumentSummary | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);

  // ── Filters ────────────────────────────────────────────────────────────────
  const [fTypes, setFTypes] = useState<FilterOption[]>([]);
  const [fStatuses, setFStatuses] = useState<FilterOption[]>([]);
  const [fFormats, setFFormats] = useState<FilterOption[]>([]);
  const [fLangs, setFLangs] = useState<FilterOption[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (localStorage.getItem(VIEW_MODE_KEY) as ViewMode) || "grid"
  );

  // ── AI modal state ─────────────────────────────────────────────────────────
  const [aiStep, setAiStep] = useState<"processing" | "result" | null>(null);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null);
  const [pendingUpload, setPendingUpload] = useState<DocumentUploadResponse | null>(null);

  // ── Similarity modal state ─────────────────────────────────────────────────
  const [showSimilarityModal, setShowSimilarityModal] = useState(false);
  const [checkingSimilarity, setCheckingSimilarity] = useState(false);
  const [similarityMatches, setSimilarityMatches] = useState<SimilarityMatch[]>([]);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  useEffect(() => {
    localStorage.setItem(VIEW_MODE_KEY, viewMode);
  }, [viewMode]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentsService.list(0, 100);
      setDocs(filterVisibleDocs(res.documents));
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    void load();
  }, [load]);

  // ── NEW: single source of truth for delete permission ────────────────────
  const canDelete = (doc: DocumentSummary) =>
    isAdmin || (userId != null && doc.uploadedBy === userId);

  // ── Progress simulation ────────────────────────────────────────────────────
  const simulateProgress = (onDone: () => void) => {
    const steps: Array<{ target: number; duration: number }> = [
      { target: 40, duration: 5000 },
      { target: 75, duration: 5000 },
      { target: 95, duration: 5000 },
    ];
    let current = 0;
    let stepIndex = 0;

    const runStep = () => {
      if (stepIndex >= steps.length) { onDone(); return; }
      const { target, duration } = steps[stepIndex];
      const start = current;
      const startTime = performance.now();
      const tick = () => {
        const elapsed = performance.now() - startTime;
        const ratio = Math.min(elapsed / duration, 1);
        current = Math.round(start + (target - start) * ratio);
        setAiProgress(current);
        if (ratio < 1) requestAnimationFrame(tick);
        else { stepIndex++; runStep(); }
      };
      requestAnimationFrame(tick);
    };
    runStep();
  };

  // ── Core upload (after similarity check passes) ────────────────────────────

  const proceedWithUpload = async (file: File, forceNew = false) => {
    setUploading(true);
    setAiStep("processing");
    setAiProgress(0);

    const uploadPromise = documentsService.upload(file, undefined, forceNew);
    const simulationPromise = new Promise<void>((resolve) => { simulateProgress(resolve); });

    try {
      const [result] = await Promise.all([uploadPromise, simulationPromise]);
      setPendingUpload(result);
      setAiProgress(100);
      setAiExplanation({
        classification: result.prediction.type,
        classificationConfidence: result.prediction.confidence,
        extractedLanguage: result.language.code,
        languageConfidence: result.language.confidence,
        tags: result.tags.map((tg) => tg.label),
      });
      setAiStep("result");
      await load();
    } catch (err) {
      setAiStep(null);
      setAiProgress(0);
      const status =
        (err as { response?: { status?: number } })?.response?.status === 409
          ? "warning"
          : "error";
      toast({ status, title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setUploading(false);
    }
  };

  // ── File entry point: run similarity check first ───────────────────────────
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    const validationError = validateFileBeforeUpload(file);
    if (validationError) {
      toast({ status: "error", title: validationError });
      return;
    }

    setPendingFile(file);
    setCheckingSimilarity(true);
    setSimilarityMatches([]);
    setShowSimilarityModal(true);

    try {
      const simResult = await documentsService.checkSimilarity(file);

      if (simResult.matches && simResult.matches.length > 0) {
        setSimilarityMatches(simResult.matches);
        setCheckingSimilarity(false);
        return;
      }
    } catch {
      // Similarity check failed silently — just proceed with upload
    }

    setShowSimilarityModal(false);
    setCheckingSimilarity(false);
    await proceedWithUpload(file);
    setPendingFile(null);
  };

  const handleSimilarityNewDocument = () => {
    const file = pendingFile;
    setShowSimilarityModal(false);
    setSimilarityMatches([]);
    setPendingFile(null);
    if (file) void proceedWithUpload(file, true);
  };

  const handleSimilarityNewVersion = (documentId: string) => {
    setShowSimilarityModal(false);
    setSimilarityMatches([]);
    setPendingFile(null);
    navigate(`/documents/${documentId}/history`);
  };

  const handleSimilarityCancel = () => {
    setShowSimilarityModal(false);
    setSimilarityMatches([]);
    setPendingFile(null);
    setCheckingSimilarity(false);
  };

  // ── AI modal: confirm ──────────────────────────────────────────────────────
  const handleConfirmAI = async () => {
    if (!pendingUpload || !aiExplanation) { setAiStep(null); return; }
    try {
      await documentsService.verify(pendingUpload.documentId, {
        type: aiExplanation.classification ?? null,
        languageCode: aiExplanation.extractedLanguage ?? null,
        tags: aiExplanation.tags,
      });

      const isReupload = (pendingUpload as { isReupload?: boolean }).isReupload;
      const newVersion = (pendingUpload as { newVersion?: string }).newVersion;

      toast({
        status: "success",
        title: isReupload
          ? t("documents.reuploaded", "New version created")
          : t("documents.uploaded"),
        description: isReupload && newVersion ? `v${newVersion} saved` : undefined,
      });
      await load();
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setAiStep(null);
      setAiProgress(0);
      setPendingUpload(null);
    }
  };

  // ── AI modal: reject ───────────────────────────────────────────────────────
  const handleRejectAI = () => {
    setAiStep(null);
    setAiProgress(0);
    const isReupload = (pendingUpload as { isReupload?: boolean } | null)?.isReupload;
    const newVersion = (pendingUpload as { newVersion?: string } | null)?.newVersion;
    setPendingUpload(null);
    toast({
      status: "info",
      title: isReupload
        ? t("documents.reuploaded", "New version created")
        : t("documents.uploaded"),
      description: isReupload && newVersion ? `v${newVersion} saved` : undefined,
    });
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const requestDelete = (doc: DocumentSummary) => { setToDelete(doc); onOpen(); };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await documentsService.delete(toDelete.id);
      toast({ status: "success", title: t("documents.deleted") });
      setDocs((prev) => prev.filter((d) => d.id !== toDelete.id));
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      onClose();
      setToDelete(null);
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString(i18n.language, {
      year: "numeric", month: "short", day: "numeric",
    });

  const uniq = (arr: (string | null | undefined)[]): string[] =>
    Array.from(new Set(arr.filter((v): v is string => Boolean(v))));

  const typeOptions: FilterOption[] = uniq(docs.map((d) => d.type)).map((v) => ({ value: v, label: v }));
  const statusOptions: FilterOption[] = uniq(docs.map((d) => d.status)).map((v) => ({ value: v, label: v }));
  const formatOptions: FilterOption[] = uniq(docs.map((d) => d.format)).map((v) => ({ value: v, label: v.toUpperCase() }));
  const langMap = new Map<string, string>();
  docs.forEach((d) => { if (d.languageCode && !langMap.has(d.languageCode)) langMap.set(d.languageCode, d.languageName ?? d.languageCode); });
  const langOptions: FilterOption[] = Array.from(langMap.entries()).map(([code, name]) => ({ value: code, label: `${name} (${code.toUpperCase()})` }));

  const has = (opts: FilterOption[], v?: string | null) =>
    opts.length === 0 || (v != null && opts.some((o) => o.value === v));

  const filtered = docs.filter(
    (d) => has(fTypes, d.type) && has(fStatuses, d.status) && has(fFormats, d.format) && has(fLangs, d.languageCode)
  );

  const anyFilter = fTypes.length + fStatuses.length + fFormats.length + fLangs.length > 0;

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg">{t("documents.title")}</Heading>
        <Text color="gray.500">{t("documents.subtitle")}</Text>
      </Box>

      {/* ── Upload dropzone ── */}
      <Box
        bg={isDragging ? "brand.50" : dropBg}
        borderWidth="2px"
        borderStyle="dashed"
        borderColor={isDragging ? "brand.400" : dropBorder}
        borderRadius="xl"
        p={{ base: 6, md: 10 }}
        textAlign="center"
        cursor="pointer"
        transition="all 0.2s"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); void handleFiles(e.dataTransfer.files); }}
        _dark={{ bg: isDragging ? "brand.900" : dropBg }}
      >
        <Flex direction="column" align="center" gap={2}>
          <Icon as={FiUploadCloud} boxSize={10} color="brand.500" />
          <Text fontWeight="semibold">{t("documents.uploadDrop")}</Text>
          <Text fontSize="sm" color="gray.500">{t("documents.uploadFormats")}</Text>
          {uploading && <Spinner size="sm" mt={2} />}
        </Flex>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.eml,.msg"
          hidden
          onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }}
        />
      </Box>

      {/* ── Document list ── */}
      <Box bg={cardBg} p={{ base: 3, md: 5 }} borderRadius="xl" borderWidth="1px" borderColor={border}>
        {/* Filters + view toggle */}
        <Flex wrap="wrap" gap={3} mb={4} align="end">
          <MultiSelectFilter label={t("filters.type")} options={typeOptions} value={fTypes} onChange={setFTypes} />
          <MultiSelectFilter label={t("filters.status")} options={statusOptions} value={fStatuses} onChange={setFStatuses} />
          <MultiSelectFilter label={t("filters.format")} options={formatOptions} value={fFormats} onChange={setFFormats} />
          <MultiSelectFilter label={t("filters.language")} options={langOptions} value={fLangs} onChange={setFLangs} />
          {anyFilter && (
            <Button size="sm" variant="ghost" onClick={() => { setFTypes([]); setFStatuses([]); setFFormats([]); setFLangs([]); }}>
              {t("filters.reset")}
            </Button>
          )}
          <Box flex="1" />
          <ButtonGroup size="sm" isAttached variant="outline">
            <Tooltip label={t("documents.viewGrid")}>
              <IconButton aria-label={t("documents.viewGrid")} icon={<Icon as={FiGrid} />} isActive={viewMode === "grid"} onClick={() => setViewMode("grid")} colorScheme={viewMode === "grid" ? "brand" : undefined} variant={viewMode === "grid" ? "solid" : "outline"} />
            </Tooltip>
            <Tooltip label={t("documents.viewList")}>
              <IconButton aria-label={t("documents.viewList")} icon={<Icon as={FiList} />} isActive={viewMode === "list"} onClick={() => setViewMode("list")} colorScheme={viewMode === "list" ? "brand" : undefined} variant={viewMode === "list" ? "solid" : "outline"} />
            </Tooltip>
          </ButtonGroup>
        </Flex>

        {/* Content */}
        {loading ? (
          <HStack justify="center" py={10}><Spinner /></HStack>
        ) : filtered.length === 0 ? (
          <Text color="gray.500" textAlign="center" py={10}>
            {docs.length === 0 ? t("documents.noDocuments") : t("common.empty")}
          </Text>
        ) : viewMode === "grid" ? (
          <SimpleGrid columns={{ base: 1, sm: 2, md: 3, xl: 4 }} spacing={4}>
            {filtered.map((d) => (
              <DocumentCard
                key={d.id}
                doc={d}
                onView={() => navigate(`/documents/${d.id}`)}
                onDelete={canDelete(d) ? () => requestDelete(d) : undefined}
              />
            ))}
          </SimpleGrid>
        ) : (
          <TableContainer>
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th>{t("documents.docName")}</Th>
                  <Th display={{ base: "none", md: "table-cell" }}>{t("documents.format")}</Th>
                  <Th display={{ base: "none", lg: "table-cell" }}>{t("documents.size")}</Th>
                  <Th>{t("documents.type")}</Th>
                  <Th>{t("documents.status")}</Th>
                  <Th display={{ base: "none", md: "table-cell" }}>{t("documents.uploadDate")}</Th>
                  <Th>{t("common.actions")}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {filtered.map((d) => (
                  <Tr
                    key={d.id}
                    cursor="pointer"
                    _hover={{ bg: useColorModeValue("gray.50", "gray.700") }}
                    onClick={() => navigate(`/documents/${d.id}`)}
                  >
                    <Td maxW="250px" isTruncated>
                      <HStack><Icon as={FiFile} color="gray.400" /><Text>{d.docName}</Text></HStack>
                    </Td>
                    <Td display={{ base: "none", md: "table-cell" }}><Badge variant="subtle">{d.format}</Badge></Td>
                    <Td display={{ base: "none", lg: "table-cell" }}>{formatBytes(d.size)}</Td>
                    <Td>{d.type ?? "—"}</Td>
                    <Td><Badge colorScheme={statusColor[d.status] ?? "gray"}>{d.status}</Badge></Td>
                    <Td display={{ base: "none", md: "table-cell" }}>{fmtDate(d.uploadDate)}</Td>
                    <Td>
                      <HStack spacing={1}>
                        <IconButton
                          aria-label={t("documents.details")}
                          title={t("documents.details")}
                          size="sm"
                          variant="ghost"
                          icon={<ViewIcon />}
                          onClick={(e) => { e.stopPropagation(); navigate(`/documents/${d.id}`); }}
                        />
                        {canDelete(d) && (
                          <IconButton
                            aria-label="delete"
                            size="sm"
                            variant="ghost"
                            colorScheme="red"
                            icon={<DeleteIcon />}
                            onClick={(e) => { e.stopPropagation(); requestDelete(d); }}
                          />
                        )}
                      </HStack>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Box>

      {/* ── Delete confirmation dialog ── */}
      <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>{t("common.confirm")}</AlertDialogHeader>
            <AlertDialogBody>{t("documents.deleteConfirm")}</AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose} variant="ghost">{t("common.cancel")}</Button>
              <Button colorScheme="red" ms={3} onClick={confirmDelete}>{t("common.delete")}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>

      {/* ── Similarity check modal (shown FIRST) ── */}
      <SimilarDocumentModal
        isOpen={showSimilarityModal}
        matches={similarityMatches}
        loading={checkingSimilarity}
        onNewDocument={handleSimilarityNewDocument}
        onNewVersion={handleSimilarityNewVersion}
        onCancel={handleSimilarityCancel}
      />

      {/* ── AI upload result modal (shown AFTER similarity passes) ── */}
      <AIConfirmModal
        isOpen={aiStep !== null}
        step={aiStep ?? "processing"}
        progress={aiProgress}
        explanation={aiExplanation}
        onExplanationChange={setAiExplanation}
        onClose={() => setAiStep(null)}
        onConfirm={handleConfirmAI}
        onReject={handleRejectAI}
      />
    </Stack>
  );
}