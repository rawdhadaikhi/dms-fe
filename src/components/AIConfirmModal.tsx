import { useState } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Text,
  VStack,
  Progress,
  Stack,
  Box,
  HStack,
  Icon,
  Badge,
  Select,
  Input,
  Tag,
  TagLabel,
  TagCloseButton,
  Wrap,
  WrapItem,
  Divider,
  CircularProgress,
  CircularProgressLabel,
} from "@chakra-ui/react";
import { FiCpu, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { AIThinkingDots } from "./AIThinkingDots";
import type { AIExplanation } from "../types/ai";
import { useTranslation } from "react-i18next";

type AIStep = "processing" | "result";

const TYPE_OPTIONS = ["contract", "invoice", "report", "email", "other"];
const LANGUAGE_OPTIONS = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "中文" },
];

type Props = {
  isOpen: boolean;
  step: AIStep;
  progress: number;
  explanation: AIExplanation | null;
  onExplanationChange: (e: AIExplanation) => void;
  onClose: () => void;
  onConfirm: () => void;
  onReject: () => void;
};

function ConfidenceRing({ value, colorScheme }: { value: number; colorScheme: string }) {
  const pct = Math.round(value * 100);
  const color =
    colorScheme === "green"
      ? "green.400"
      : colorScheme === "yellow"
      ? "yellow.400"
      : "red.400";
  return (
    <CircularProgress value={pct} color={color} size="56px" thickness="10px">
      <CircularProgressLabel fontWeight="bold" fontSize="xs">
        {pct}%
      </CircularProgressLabel>
    </CircularProgress>
  );
}

function confidenceScheme(v: number) {
  if (v >= 0.75) return "green";
  if (v >= 0.5) return "yellow";
  return "red";
}

export function AIConfirmModal({
  isOpen,
  step,
  progress,
  explanation,
  onExplanationChange,
  onClose,
  onConfirm,
  onReject,
}: Props) {
  const { t } = useTranslation();
  const [tagDraft, setTagDraft] = useState("");

  const getStepLabel = () => {
    if (progress < 40) return t("ai.step.language");
    if (progress < 75) return t("ai.step.classification");
    return t("ai.step.tags");
  };

  const langLabel = (code: string) =>
    LANGUAGE_OPTIONS.find((l) => l.code === code)?.label ?? code.toUpperCase();

  const addTag = (val: string) => {
    if (!explanation) return;
    const v = val.trim().toLowerCase();
    if (!v || explanation.tags.includes(v)) return;
    onExplanationChange({ ...explanation, tags: [...explanation.tags, v] });
    setTagDraft("");
  };

  const removeTag = (tag: string) => {
    if (!explanation) return;
    onExplanationChange({ ...explanation, tags: explanation.tags.filter((tg) => tg !== tag) });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="xl" closeOnOverlayClick={false}>
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent>
        <ModalHeader borderBottomWidth="1px">
          <HStack spacing={3}>
            <Icon
              as={step === "processing" ? FiCpu : FiCheckCircle}
              boxSize={5}
              color={step === "processing" ? "blue.400" : "green.400"}
            />
            <Text fontWeight="bold">
              {step === "processing" ? t("ai.titleProcessing") : t("ai.titleResult")}
            </Text>
          </HStack>
        </ModalHeader>

        <ModalBody py={6}>
          {step === "processing" && (
            <VStack spacing={6}>
              <AIThinkingDots size={12} />
              <Text fontWeight="semibold" fontSize="md" textAlign="center">
                {t("ai.analyzing")}
              </Text>
              <Text color="gray.500" fontSize="sm" textAlign="center">
                {getStepLabel()}
              </Text>
              <Progress
                value={progress}
                w="100%"
                borderRadius="full"
                colorScheme="blue"
                hasStripe
                isAnimated
              />
              <Text fontSize="xs" color="gray.400">
                {progress}%
              </Text>
            </VStack>
          )}

          {step === "result" && explanation && (
            <Stack spacing={5}>
              {/* HUMAN SUMMARY */}
              <Box
                bg="blue.50"
                _dark={{ bg: "blue.900" }}
                borderRadius="lg"
                p={4}
                borderLeft="4px solid"
                borderColor="blue.400"
              >
                <HStack mb={2}>
                  <Icon as={FiAlertCircle} color="blue.400" />
                  <Text fontWeight="bold" fontSize="sm" color="blue.600" _dark={{ color: "blue.200" }}>
                    {t("ai.summaryTitle")}
                  </Text>
                </HStack>
                <Text fontSize="sm" lineHeight="tall">
                  {t("ai.summaryText", {
                    language: langLabel(explanation.extractedLanguage ?? ""),
                    languagePct: Math.round(explanation.languageConfidence * 100),
                    type: explanation.classification ?? "—",
                    typePct: Math.round(explanation.classificationConfidence * 100),
                    tags:
                      explanation.tags.length > 0
                        ? explanation.tags.join(", ")
                        : t("ai.noTags"),
                  })}
                </Text>
              </Box>

              <Divider />

              {/* LANGUAGE */}
              <HStack spacing={4} align="start">
                <ConfidenceRing
                  value={explanation.languageConfidence}
                  colorScheme={confidenceScheme(explanation.languageConfidence)}
                />
                <Box flex="1">
                  <Text fontSize="xs" color="gray.500" mb={1}>
                    {t("ai.languageDetected")}
                  </Text>
                  <Select
                    size="sm"
                    value={explanation.extractedLanguage ?? ""}
                    onChange={(e) =>
                      onExplanationChange({ ...explanation, extractedLanguage: e.target.value })
                    }
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.code.toUpperCase()})
                      </option>
                    ))}
                  </Select>
                </Box>
                <Badge
                  colorScheme={confidenceScheme(explanation.languageConfidence)}
                  alignSelf="center"
                  px={2}
                  py={1}
                >
                  {Math.round(explanation.languageConfidence * 100)}%
                </Badge>
              </HStack>

              {/* CLASSIFICATION */}
              <HStack spacing={4} align="start">
                <ConfidenceRing
                  value={explanation.classificationConfidence}
                  colorScheme={confidenceScheme(explanation.classificationConfidence)}
                />
                <Box flex="1">
                  <Text fontSize="xs" color="gray.500" mb={1}>
                    {t("ai.typeDetected")}
                  </Text>
                  <Select
                    size="sm"
                    value={explanation.classification ?? ""}
                    onChange={(e) =>
                      onExplanationChange({ ...explanation, classification: e.target.value })
                    }
                  >
                    <option value="">—</option>
                    {TYPE_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o.charAt(0).toUpperCase() + o.slice(1)}
                      </option>
                    ))}
                  </Select>
                </Box>
                <Badge
                  colorScheme={confidenceScheme(explanation.classificationConfidence)}
                  alignSelf="center"
                  px={2}
                  py={1}
                >
                  {Math.round(explanation.classificationConfidence * 100)}%
                </Badge>
              </HStack>

              {/* TAGS */}
              <Box>
                <Text fontSize="xs" color="gray.500" mb={2}>
                  {t("ai.tagsExtracted")}
                </Text>
                {explanation.tags.length > 0 && (
                  <Wrap mb={3}>
                    {explanation.tags.map((tag) => (
                      <WrapItem key={tag}>
                        <Tag size="md" colorScheme="brand" variant="subtle" borderRadius="full">
                          <TagLabel>{tag}</TagLabel>
                          <TagCloseButton onClick={() => removeTag(tag)} />
                        </Tag>
                      </WrapItem>
                    ))}
                  </Wrap>
                )}
                <HStack>
                  <Input
                    size="sm"
                    placeholder={t("ai.addTagPlaceholder")}
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagDraft);
                      }
                    }}
                  />
                  <Button size="sm" onClick={() => addTag(tagDraft)} isDisabled={!tagDraft.trim()}>
                    +
                  </Button>
                </HStack>
              </Box>
            </Stack>
          )}
        </ModalBody>

        <ModalFooter borderTopWidth="1px" gap={2}>
          {step === "result" && (
            <>
              <Button variant="ghost" colorScheme="red" onClick={onReject}>
                {t("common.reject")}
              </Button>
              <Button colorScheme="green" onClick={onConfirm}>
                {t("ai.confirmResults")}
              </Button>
            </>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}