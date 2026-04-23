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
  Divider,
  Spinner,
  useColorModeValue,
  Code,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  SimpleGrid,
  Tag,
  TagLabel,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import { logsService } from "../services/logs.services.ts";
import type { LogEntry } from "../types/api";
import { extractErrorMessage } from "../services/api.services.ts";

const statusColor: Record<string, string> = {
  success: "green",
  partial: "yellow",
  failed: "red",
};

interface Props {
  logId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export function LogDetailDrawer({ logId, isOpen, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const sectionBg = useColorModeValue("gray.50", "gray.900");
  const codeBg = useColorModeValue("gray.100", "gray.700");

  const [log, setLog] = useState<LogEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !logId) {
      setLog(null);
      setError(null);
      return;
    }
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        setLog(await logsService.get(logId));
      } catch (e) {
        setError(extractErrorMessage(e, t("errors.serverError")));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isOpen, logId, t]);

  const fmt = (s: string) => new Date(s).toLocaleString(i18n.language);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "lg" }} placement="end">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerCloseButton />
        <DrawerHeader borderBottomWidth="1px">{t("logs.detailsTitle")}</DrawerHeader>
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
          {log && (
            <Stack spacing={0}>
              <Box p={6}>
                <Heading size="md" mb={1}>
                  {log.action}
                </Heading>
                <HStack spacing={2} mt={2} flexWrap="wrap">
                  <Badge colorScheme={statusColor[log.status] ?? "gray"}>{log.status}</Badge>
                  {log.fileFormat && <Badge variant="outline">{log.fileFormat}</Badge>}
                  {log.totalDurationMs != null && (
                    <Badge variant="subtle">{log.totalDurationMs.toFixed(0)} ms</Badge>
                  )}
                </HStack>
                <Text fontSize="xs" color="gray.500" mt={2}>
                  {fmt(log.timestamp)}
                </Text>
              </Box>

              <Divider />

              <Box p={6} bg={sectionBg}>
                <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                  {t("logs.context")}
                </Heading>
                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                  <Info label={t("logs.filename")} value={log.filename ?? "—"} />
                  <Info
                    label={t("logs.fileSize")}
                    value={log.fileSize != null ? `${(log.fileSize / 1024).toFixed(1)} KB` : "—"}
                  />
                  <Info label={t("logs.correlationId")} value={log.correlationId ?? "—"} mono />
                  <Info label={t("logs.documentId")} value={log.documentId ?? "—"} mono />
                </SimpleGrid>
              </Box>

              <Divider />

              {log.steps && log.steps.length > 0 && (
                <>
                  <Box p={6}>
                    <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                      {t("logs.steps")} ({log.steps.length})
                    </Heading>
                    <Accordion allowToggle>
                      {log.steps.map((step, idx) => (
                        <AccordionItem key={idx} borderColor={sectionBg}>
                          <AccordionButton
                            _hover={{ bg: sectionBg }}
                            borderRadius="md"
                            px={3}
                          >
                            <HStack flex="1" textAlign="start" spacing={3}>
                              <Box color={step.ok ? "green.500" : "red.500"}>
                                {step.ok ? <FiCheckCircle /> : <FiXCircle />}
                              </Box>
                              <Text fontWeight="medium" fontSize="sm">
                                {step.name}
                              </Text>
                              <Text fontSize="xs" color="gray.500">
                                {step.durationMs?.toFixed(1)} ms
                              </Text>
                            </HStack>
                            <AccordionIcon />
                          </AccordionButton>
                          <AccordionPanel pb={4} px={3}>
                            <Code
                              display="block"
                              whiteSpace="pre-wrap"
                              p={3}
                              bg={codeBg}
                              fontSize="xs"
                              borderRadius="md"
                              wordBreak="break-word"
                            >
                              {JSON.stringify(step, null, 2)}
                            </Code>
                          </AccordionPanel>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </Box>
                  <Divider />
                </>
              )}

              {log.prediction && (
                <>
                  <Box p={6} bg={sectionBg}>
                    <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                      {t("documents.prediction")}
                    </Heading>
                    <HStack>
                      <Badge colorScheme="purple" fontSize="sm" px={2} py={1}>
                        {log.prediction.type}
                      </Badge>
                      <Text fontSize="sm" color="gray.500">
                        {Math.round(log.prediction.confidence * 100)}%
                      </Text>
                    </HStack>
                    {log.language && (
                      <HStack mt={3}>
                        <Badge colorScheme="teal" fontSize="sm" px={2} py={1}>
                          {log.language.code.toUpperCase()}
                        </Badge>
                        <Text fontSize="sm" color="gray.500">
                          {Math.round(log.language.confidence * 100)}%
                        </Text>
                      </HStack>
                    )}
                  </Box>
                  <Divider />
                </>
              )}

              {log.tags && log.tags.length > 0 && (
                <>
                  <Box p={6}>
                    <Heading size="xs" textTransform="uppercase" color="gray.500" mb={3}>
                      {t("documents.tags")}
                    </Heading>
                    <Wrap>
                      {log.tags.map((tag, i) => (
                        <WrapItem key={i}>
                          <Tag size="md" colorScheme="brand" variant="subtle" borderRadius="full">
                            <TagLabel>
                              {tag.label}{" "}
                              <Text as="span" opacity={0.6}>
                                ({tag.score.toFixed(2)})
                              </Text>
                            </TagLabel>
                          </Tag>
                        </WrapItem>
                      ))}
                    </Wrap>
                  </Box>
                  <Divider />
                </>
              )}

              {log.error && (
                <Box p={6} bg={useColorModeValue("red.50", "red.900")}>
                  <Heading size="xs" textTransform="uppercase" color="red.500" mb={3}>
                    {t("logs.errorSection")}
                  </Heading>
                  <Text fontSize="sm" fontWeight="semibold">
                    {log.error.type}
                  </Text>
                  <Text fontSize="sm" mb={2}>
                    {log.error.message}
                  </Text>
                  {log.error.traceback && (
                    <Code
                      display="block"
                      whiteSpace="pre-wrap"
                      p={3}
                      bg={codeBg}
                      fontSize="xs"
                      borderRadius="md"
                      maxH="300px"
                      overflowY="auto"
                    >
                      {log.error.traceback}
                    </Code>
                  )}
                </Box>
              )}
            </Stack>
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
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
