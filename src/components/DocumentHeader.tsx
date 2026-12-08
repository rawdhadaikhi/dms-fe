// components/document-detail/DocumentInfoPanel.tsx
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Button,
  Divider,
  SimpleGrid,
  Alert,
  AlertIcon,
  ButtonGroup,
  FormControl,
  FormLabel,
  Input,
  Select,
  Tag,
  TagLabel,
  TagCloseButton,
  Wrap,
  WrapItem,
  Heading,
  Progress,
  Flex,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import {
  CheckIcon,
  EditIcon,
  CloseIcon,
  DeleteIcon,
  DownloadIcon,
  ViewIcon
} from "@chakra-ui/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { documentsService } from "../services/documents.services";
import { extractErrorMessage } from "../services/api.services";
import type { DocumentDetail } from "../types/api";
import { DocumentViewerModal } from "./DocumentViewerModal";

// ─── Constants ─────────────────────────────────────────────────────────────────

const TYPE_OPTIONS = ["contract", "invoice", "email", "report"];

const LANGUAGE_OPTIONS = [
  { code: "fr", name: "French" },
  { code: "en", name: "English" },
  { code: "ar", name: "Arabic" },
  { code: "de", name: "German" },
  { code: "es", name: "Spanish" },
  { code: "it", name: "Italian" },
  { code: "pt", name: "Portuguese" },
  { code: "ja", name: "Japanese" },
];

const statusColor: Record<string, string> = {
  analyzed: "green",
  to_verify: "yellow",
  failed: "red",
  processing: "blue",
  uploaded: "gray",
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatBytes(n: number): string {
  if (!n) return "0 B";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function InfoRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <Box>
      <Text fontSize="xs" color="gray.500" textTransform="uppercase" mb={1}>
        {label}
      </Text>
      <Text
        fontSize="sm"
        fontFamily={mono ? "mono" : undefined}
        wordBreak="break-word"
        noOfLines={2}
      >
        {value}
      </Text>
    </Box>
  );
}

// ─── Props ─────────────────────────────────────────────────────────────────────

type DocumentInfoPanelProps = Readonly<{
  detail: DocumentDetail;
  onDetailUpdated: (updated: DocumentDetail) => void;
  onDeleted: () => void;
}>;

// ─── Component ─────────────────────────────────────────────────────────────────

export function DocumentInfoPanel({
  detail,
  onDetailUpdated,
  onDeleted,
}: DocumentInfoPanelProps) {
  const toast = useToast();
  const { t, i18n } = useTranslation();

  const cardBg = useColorModeValue("white", "gray.800");
  const muted = useColorModeValue("gray.500", "gray.400");
  const sectionBg = useColorModeValue("gray.50", "gray.900");
  const border = useColorModeValue("gray.200", "gray.700");

  const isRTL = i18n.language === "ar";

  // ── Edit state ─────────────────────────────────────────────────────────────
  const [isViewOpen, setIsViewOpen] = useState(false);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [eType, setEType] = useState(detail.type ?? "");
  const [eLang, setELang] = useState(detail.language?.code ?? "");
  const [eTags, setETags] = useState<string[]>(
    detail.aiResult?.tags?.map((x) => x.label) ?? []
  );
  const [tagDraft, setTagDraft] = useState("");

  const resetEditState = (d: DocumentDetail) => {
    setEType(d.type ?? "");
    setELang(d.language?.code ?? "");
    setETags(d.aiResult?.tags?.map((x) => x.label) ?? []);
    setTagDraft("");
  };

  const startEdit = () => {
    resetEditState(detail);
    setEditing(true);
  };

  const cancelEdit = () => {
    resetEditState(detail);
    setEditing(false);
  };

  const addTag = () => {
    const value = tagDraft.trim().toLowerCase();
    if (!value) return;
    if (!eTags.includes(value)) setETags((prev) => [...prev, value]);
    setTagDraft("");
  };

  const removeTag = (label: string) =>
    setETags((prev) => prev.filter((t) => t !== label));

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await documentsService.verify(detail.id, {
        type: eType || undefined,
        languageCode: eLang || undefined,
        tags: eTags,
      });

      resetEditState(updated);
      setEditing(false);
      onDetailUpdated(updated);

      toast({
        title: t("documents.documentUpdated"),
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("documents.updateFailed")),
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setSaving(false);
    }
  };

  // ── Download ───────────────────────────────────────────────────────────────

  const apiBase = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

  const handleDownload = () => {
    window.open(
      `${apiBase}/documents/${detail.id}/file`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // ── Delete ─────────────────────────────────────────────────────────────────

  const handleDelete = async () => {
    const confirmed = window.confirm(
      t("documents.confirmDeleteName", { name: detail.docName })
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await documentsService.delete(detail.id);

      toast({
        title: t("documents.deleted"),
        status: "success",
        duration: 2500,
        isClosable: true,
      });

      onDeleted();
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("documents.deleteFailed")),
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setDeleting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <VStack spacing={6} align="stretch" dir={isRTL ? "rtl" : "ltr"}>
        {/* ── Header card ── */}
        <Box
          bg={cardBg}
          borderRadius="xl"
          shadow="sm"
          border="1px solid"
          borderColor={border}
          overflow="hidden"
        >
          {/* Title row */}
          <Box p={6}>
  <Flex
    justify="space-between"
    align={{ base: "start", md: "center" }}
    gap={4}
    wrap="wrap"
  >
    <Box flex="1" minW={{ base: "100%", md: "260px" }}>
      <Heading size="md" mb={2} noOfLines={2}>
        {detail.docName}
      </Heading>

      <HStack spacing={2} flexWrap="wrap">
        <Badge variant="solid" colorScheme="blue">
          {detail.format?.toUpperCase()}
        </Badge>
        <Badge colorScheme={statusColor[detail.status] ?? "gray"}>
          {detail.status}
        </Badge>
        {detail.type && (
          <Badge colorScheme="purple" variant="subtle">
            {detail.type}
          </Badge>
        )}
        {detail.language?.code && (
          <Badge variant="outline">
            {detail.language.code.toUpperCase()}
          </Badge>
        )}
      </HStack>
    </Box>

    <HStack
      spacing={3}
      align="center"
      flexWrap="wrap"
      justify={{ base: "flex-start", md: "flex-end" }}
      w={{ base: "100%", md: "auto" }}
    >
      <Button
        size="sm"
        leftIcon={<DownloadIcon />}
        variant="outline"
        onClick={handleDownload}
      >
        {t("documents.download")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        colorScheme="orange"
        leftIcon={<ViewIcon />}
        onClick={() => setIsViewOpen(true)}
      >
        View
      </Button>

      {!editing && detail.status !== "to_verify" && (
        <Button
          size="sm"
          leftIcon={<EditIcon />}
          variant="outline"
          colorScheme="cyan"
          onClick={startEdit}
        >
          {t("common.edit")}
        </Button>
      )}

      <Button
        size="sm"
        leftIcon={<DeleteIcon />}
        colorScheme="red"
        variant="ghost"
        onClick={handleDelete}
        isLoading={deleting}
      >
        {t("common.delete")}
      </Button>
    </HStack>
  </Flex>
</Box>

          <Divider />

          {/* Metadata + tags */}
          <Box p={6} bg={sectionBg}>
            <SimpleGrid columns={{ base: 1, md: 4 }} spacing={4}>
              <InfoRow
                label={t("documents.fileSize")}
                value={formatBytes(detail.size)}
              />
              <InfoRow
                label={t("documents.uploadedOn")}
                value={formatDate(detail.uploadDate)}
              />
              <InfoRow
                label={t("documents.language")}
                value={
                  detail.language
                    ? `${detail.language.name} (${detail.language.code.toUpperCase()})`
                    : "—"
                }
              />
              <InfoRow
                label={t("documents.aiProcessed")}
                value={formatDate(detail.aiResult?.processedAt)}
              />
            </SimpleGrid>

            <Box mt={4}>
              <Text fontSize="xs" color={muted} mb={2}>
                {t("documents.tags")}
              </Text>

              {!detail.aiResult?.tags?.length ? (
                <Text fontSize="sm" color={muted}>
                  {t("documents.noTagsAvailable")}
                </Text>
              ) : (
                <Wrap>
                  {detail.aiResult.tags.map((tag) => (
                    <WrapItem key={tag.id}>
                      <Tag
                        size="md"
                        colorScheme="blue"
                        variant="subtle"
                        borderRadius="full"
                      >
                        <TagLabel>{tag.label}</TagLabel>
                      </Tag>
                    </WrapItem>
                  ))}
                </Wrap>
              )}
            </Box>
          </Box>
        </Box>

        {/* ── To-verify alert ── */}
        {detail.status === "to_verify" && !editing && (
          <Alert status="warning" borderRadius="xl">
            <AlertIcon />
            <Box flex="1">{t("documents.verifyInfo")}</Box>
            <Button
              size="sm"
              colorScheme="yellow"
              leftIcon={<EditIcon />}
              onClick={startEdit}
            >
              {t("documents.verify")}
            </Button>
          </Alert>
        )}

        {/* ── Edit form ── */}
        {editing && (
          <Box
            bg={cardBg}
            borderRadius="xl"
            shadow="sm"
            border="1px solid"
            borderColor={border}
            p={6}
          >
            <Heading size="sm" mb={4}>
              {t("documents.editDetails")}
            </Heading>

            <VStack spacing={4} align="stretch">
              <FormControl>
                <FormLabel fontSize="sm">{t("documents.type")}</FormLabel>
                <Input
                  list="type-options"
                  value={eType}
                  onChange={(e) => setEType(e.target.value)}
                  placeholder={t("documents.typePlaceholder")}
                  size="sm"
                />
                <datalist id="type-options">
                  {TYPE_OPTIONS.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">{t("documents.language")}</FormLabel>
                <Select
                  value={eLang}
                  onChange={(e) => setELang(e.target.value)}
                  size="sm"
                >
                  <option value="">—</option>
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.code.toUpperCase()})
                    </option>
                  ))}
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm">{t("documents.tags")}</FormLabel>

                <HStack mb={2}>
                  <Input
                    size="sm"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder={t("documents.tagPlaceholder")}
                  />
                  <Button size="sm" onClick={addTag} isDisabled={!tagDraft.trim()}>
                    +
                  </Button>
                </HStack>

                {eTags.length > 0 && (
                  <Wrap>
                    {eTags.map((label) => (
                      <WrapItem key={label}>
                        <Tag
                          size="md"
                          colorScheme="blue"
                          variant="subtle"
                          borderRadius="full"
                        >
                          <TagLabel>{label}</TagLabel>
                          <TagCloseButton onClick={() => removeTag(label)} />
                        </Tag>
                      </WrapItem>
                    ))}
                  </Wrap>
                )}
              </FormControl>

              <ButtonGroup mt={2} size="sm">
                <Button
                  colorScheme="green"
                  leftIcon={<CheckIcon />}
                  isLoading={saving}
                  onClick={handleSave}
                >
                  {t("common.save")}
                </Button>
                <Button
                  variant="outline"
                  leftIcon={<CloseIcon />}
                  onClick={cancelEdit}
                  isDisabled={saving}
                >
                  {t("common.cancel")}
                </Button>
              </ButtonGroup>
            </VStack>
          </Box>
        )}

        {/* ── AI Results card ── */}
        <Box
          bg={cardBg}
          borderRadius="xl"
          shadow="sm"
          border="1px solid"
          borderColor={border}
          p={6}
        >
          <Heading size="sm" mb={4}>
            {t("documents.aiResults")}
          </Heading>

          {!detail.aiResult ? (
            <Text color={muted}>{t("documents.noAiResult")}</Text>
          ) : (
            <VStack spacing={5} align="stretch">
              {detail.aiResult.aiType && (
                <Box>
                  {(() => {
                    const confidenceScore = detail.aiResult.aiType.confidenceScore;

                    let confidenceColorScheme: "green" | "yellow" | "red";
                    if (confidenceScore >= 0.8) {
                      confidenceColorScheme = "green";
                    } else if (confidenceScore >= 0.5) {
                      confidenceColorScheme = "yellow";
                    } else {
                      confidenceColorScheme = "red";
                    }

                    return (
                      <>
                        <HStack justify="space-between" mb={1}>
                          <Text fontSize="sm" color={muted}>
                            {t("documents.prediction")}
                          </Text>
                          <Text fontSize="sm" fontWeight="semibold">
                            {Math.round(confidenceScore * 100)}%
                          </Text>
                        </HStack>

                        <HStack mb={2}>
                          <Badge colorScheme="purple" fontSize="sm" px={2} py={1}>
                            {detail.aiResult.aiType.predictedType}
                          </Badge>
                        </HStack>

                        <Progress
                          value={confidenceScore * 100}
                          colorScheme={confidenceColorScheme}
                          size="sm"
                          borderRadius="full"
                        />
                      </>
                    );
                  })()}
                </Box>
              )}

              {detail.aiResult.aiLanguage && (
                <Box>
                  <HStack justify="space-between" mb={1}>
                    <Text fontSize="sm" color={muted}>
                      {t("documents.detectedLanguage")}
                    </Text>
                    <Text fontSize="sm" fontWeight="semibold">
                      {Math.round(
                        detail.aiResult.aiLanguage.confidenceScore * 100
                      )}
                      %
                    </Text>
                  </HStack>

                  <HStack mb={2}>
                    <Badge colorScheme="teal" fontSize="sm" px={2} py={1}>
                      {detail.aiResult.aiLanguage.predictedLanguage.toUpperCase()}
                    </Badge>
                  </HStack>

                  <Progress
                    value={detail.aiResult.aiLanguage.confidenceScore * 100}
                    colorScheme="teal"
                    size="sm"
                    borderRadius="full"
                  />
                </Box>
              )}

              <Box>
                <Text fontSize="sm" color={muted} mb={2}>
                  {t("documents.tags")}
                </Text>

                {detail.aiResult.tags.length === 0 ? (
                  <Text fontSize="sm" color={muted}>
                    {t("documents.noTags")}
                  </Text>
                ) : (
                  <Wrap>
                    {detail.aiResult.tags.map((tag) => (
                      <WrapItem key={tag.id}>
                        <Tag
                          size="md"
                          colorScheme="blue"
                          variant="subtle"
                          borderRadius="full"
                        >
                          <TagLabel>{tag.label}</TagLabel>
                        </Tag>
                      </WrapItem>
                    ))}
                  </Wrap>
                )}
              </Box>

              <Box>
                <Text fontSize="xs" color={muted}>
                  {t("documents.processedAt")}:{" "}
                  {formatDate(detail.aiResult.processedAt)}
                </Text>
              </Box>
            </VStack>
          )}
        </Box>
      </VStack>
      <DocumentViewerModal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        documentId={detail.id}
        docName={detail.docName}
        format={detail.format}
      />
    </>
  );
}