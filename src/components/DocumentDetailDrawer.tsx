import { useEffect, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Stack,
  HStack,
  Box,
  Heading,
  Text,
  Badge,
  Tag,
  TagLabel,
  TagCloseButton,
  Wrap,
  WrapItem,
  Divider,
  Progress,
  Spinner,
  useColorModeValue,
  useToast,
  Button,
  SimpleGrid,
  AspectRatio,
  Image,
  FormControl,
  FormLabel,
  Input,
  Select,
  Alert,
  AlertIcon,
  ButtonGroup,
} from "@chakra-ui/react";
import { CheckIcon, EditIcon, CloseIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { documentsService } from "../services/documents.services.ts";
import type { DocumentDetail } from "../types/api";
import { extractErrorMessage } from "../services/api.services.ts";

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

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props {
  documentId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (detail: DocumentDetail) => void;
}

export function DocumentDetailDrawer({ documentId, isOpen, onClose, onUpdated }: Props) {
  const { t, i18n } = useTranslation();
  const sectionBg = useColorModeValue("gray.50", "gray.900");
  const toast = useToast();
  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);

  // Edit mode state
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [eType, setEType] = useState("");
  const [eLang, setELang] = useState("");
  const [eTags, setETags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");

  useEffect(() => {
    if (!isOpen || !documentId) {
      setDetail(null);
      setError(null);
      setThumbError(false);
      setEditing(false);
      return;
    }
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const d = await documentsService.get(documentId);
        setDetail(d);
        setEType(d.type ?? "");
        setELang(d.language?.code ?? "");
        setETags(d.aiResult?.tags.map((x) => x.label) ?? []);
      } catch (e) {
        setError(extractErrorMessage(e, t("errors.serverError")));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isOpen, documentId, t]);

  const resetEditState = (d: DocumentDetail) => {
    setEType(d.type ?? "");
    setELang(d.language?.code ?? "");
    setETags(d.aiResult?.tags.map((x) => x.label) ?? []);
    setTagDraft("");
  };

  const startEdit = () => {
    if (detail) resetEditState(detail);
    setEditing(true);
  };

  const cancelEdit = () => {
    if (detail) resetEditState(detail);
    setEditing(false);
  };

  const addTag = () => {
    const v = tagDraft.trim().toLowerCase();
    if (!v) return;
    if (!eTags.includes(v)) setETags([...eTags, v]);
    setTagDraft("");
  };

  const removeTag = (label: string) => {
    setETags(eTags.filter((l) => l !== label));
  };

  const handleSave = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await documentsService.verify(detail.id, {
        type: eType || undefined,
        languageCode: eLang || undefined,
        tags: eTags,
      });
      setDetail(updated);
      setEditing(false);
      toast({ status: "success", title: t("documents.verified") });
      onUpdated?.(updated);
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setSaving(false);
    }
  };

  const fmtDate = (s: string) => new Date(s).toLocaleString(i18n.language);

  const apiBase =
    import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";
  const fileUrl = documentId ? `${apiBase}/documents/${documentId}/file` : "#";

  return (
    <Drawer isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "md" }} placement="end">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px">
          <HStack justify="space-between">
            <Text>{t("documents.detailsTitle")}</Text>
            {detail && !editing && detail.status !== "to_verify" && (
              <Button
                size="xs"
                variant="ghost"
                leftIcon={<EditIcon />}
                onClick={startEdit}
                me={8}
              >
                {t("common.edit")}
              </Button>
            )}
          </HStack>
        </DrawerHeader>
        <DrawerBody p={0}>
          {loading && (
            <HStack justify="center" py={16}>
              <Spinner />
            </HStack>
          )}
          {error && (
            <Box p={6}>
              <Text color="red.500">{error}</Text>
            </Box>
          )}
          {detail && (
            <Stack spacing={0}>
              {detail.format.toLowerCase() === "pdf" && !thumbError && (
                <AspectRatio ratio={16 / 10} maxH="320px">
                  <Box bg={sectionBg}>
                    <Image
                      src={documentsService.thumbnailUrl(detail.id, 800)}
                      alt={detail.docName}
                      objectFit="contain"
                      w="full"
                      h="full"
                      onError={() => setThumbError(true)}
                    />
                  </Box>
                </AspectRatio>
              )}
              <Box p={6}>
                <Heading size="md" mb={1} noOfLines={2}>
                  {detail.docName}
                </Heading>
                <HStack mt={2} spacing={2} flexWrap="wrap">
                  <Badge colorScheme={statusColor[detail.status] ?? "gray"}>
                    {detail.status}
                  </Badge>
                  {detail.type && (
                    <Badge colorScheme="purple" variant="subtle">
                      {detail.type}
                    </Badge>
                  )}
                  <Badge variant="outline">{detail.format}</Badge>
                </HStack>

                {detail.status === "to_verify" && !editing && (
                  <Alert status="warning" mt={4} borderRadius="md" fontSize="sm">
                    <AlertIcon />
                    <Box flex="1">{t("documents.verifyInfo")}</Box>
                    <Button
                      size="sm"
                      colorScheme="yellow"
                      leftIcon={<EditIcon />}
                      onClick={startEdit}
                      ms={2}
                    >
                      {t("documents.verify")}
                    </Button>
                  </Alert>
                )}
                {editing && (
                  <ButtonGroup mt={4} size="sm" w="full">
                    <Button
                      colorScheme="green"
                      leftIcon={<CheckIcon />}
                      isLoading={saving}
                      onClick={handleSave}
                      flex="1"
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
                )}
              </Box>

              <Divider />

              <Box p={6} bg={sectionBg}>
                <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                  {t("documents.metadata")}
                </Heading>
                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                  <InfoRow label={t("documents.size")} value={formatBytes(detail.size)} />
                  <InfoRow label={t("documents.uploadDate")} value={fmtDate(detail.uploadDate)} />
                  <InfoRow
                    label={t("documents.detectedLanguage")}
                    value={
                      detail.language
                        ? `${detail.language.name} (${detail.language.code})`
                        : "—"
                    }
                  />
                  <InfoRow label={t("documents.filePath")} value={detail.docPath} mono />
                </SimpleGrid>
                <Button
                  as="a"
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  mt={4}
                  variant="outline"
                >
                  {t("documents.download")}
                </Button>
              </Box>

              <Divider />

              <Box p={6}>
                <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                  {t("documents.aiResults")}
                </Heading>
                {editing ? (
                  <Stack spacing={4}>
                    <FormControl>
                      <FormLabel fontSize="sm">{t("documents.prediction")}</FormLabel>
                      <Input
                        list="type-options"
                        value={eType}
                        onChange={(e) => setEType(e.target.value)}
                        placeholder={t("documents.typeOptions")}
                        size="sm"
                      />
                      <datalist id="type-options">
                        {TYPE_OPTIONS.map((o) => (
                          <option key={o} value={o} />
                        ))}
                      </datalist>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="sm">{t("documents.detectedLanguage")}</FormLabel>
                      <Select value={eLang} onChange={(e) => setELang(e.target.value)} size="sm">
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
                          placeholder={t("documents.addTag")}
                        />
                        <Button size="sm" onClick={addTag} isDisabled={!tagDraft.trim()}>
                          +
                        </Button>
                      </HStack>
                      {eTags.length > 0 && (
                        <Wrap>
                          {eTags.map((label) => (
                            <WrapItem key={label}>
                              <Tag size="md" colorScheme="brand" variant="subtle" borderRadius="full">
                                <TagLabel>{label}</TagLabel>
                                <TagCloseButton onClick={() => removeTag(label)} />
                              </Tag>
                            </WrapItem>
                          ))}
                        </Wrap>
                      )}
                    </FormControl>
                  </Stack>
                ) : !detail.aiResult ? (
                  <Text color="gray.500">{t("documents.noAiResult")}</Text>
                ) : (
                  <Stack spacing={5}>
                    {detail.aiResult.aiType && (
                      <Box>
                        <HStack justify="space-between" mb={1}>
                          <Text fontSize="sm" color="gray.500">
                            {t("documents.prediction")}
                          </Text>
                          <Text fontSize="sm" fontWeight="semibold">
                            {Math.round(detail.aiResult.aiType.confidenceScore * 100)}%
                          </Text>
                        </HStack>
                        <HStack mb={2}>
                          <Badge colorScheme="purple" fontSize="sm" px={2} py={1}>
                            {detail.aiResult.aiType.predictedType}
                          </Badge>
                        </HStack>
                        <Progress
                          value={detail.aiResult.aiType.confidenceScore * 100}
                          colorScheme={
                            detail.aiResult.aiType.confidenceScore >= 0.8
                              ? "green"
                              : detail.aiResult.aiType.confidenceScore >= 0.5
                              ? "yellow"
                              : "red"
                          }
                          size="sm"
                          borderRadius="full"
                        />
                      </Box>
                    )}

                    {detail.aiResult.aiLanguage && (
                      <Box>
                        <HStack justify="space-between" mb={1}>
                          <Text fontSize="sm" color="gray.500">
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
                      <Text fontSize="sm" color="gray.500" mb={2}>
                        {t("documents.tags")}
                      </Text>
                      {detail.aiResult.tags.length === 0 ? (
                        <Text fontSize="sm" color="gray.400">
                          {t("documents.noTags")}
                        </Text>
                      ) : (
                        <Wrap>
                          {detail.aiResult.tags.map((tag) => (
                            <WrapItem key={tag.id}>
                              <Tag size="md" colorScheme="brand" variant="subtle" borderRadius="full">
                                <TagLabel>{tag.label}</TagLabel>
                              </Tag>
                            </WrapItem>
                          ))}
                        </Wrap>
                      )}
                    </Box>

                    <Box>
                      <Text fontSize="xs" color="gray.400">
                        {t("documents.processedAt")}:{" "}
                        {fmtDate(detail.aiResult.processedAt)}
                      </Text>
                    </Box>
                  </Stack>
                )}
              </Box>
            </Stack>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <Box>
      <Text fontSize="xs" color="gray.500">
        {label}
      </Text>
      <Text
        fontSize="sm"
        fontFamily={mono ? "mono" : undefined}
        wordBreak="break-all"
        noOfLines={2}
      >
        {value}
      </Text>
    </Box>
  );
}
