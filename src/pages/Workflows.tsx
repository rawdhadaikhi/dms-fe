import { useCallback, useEffect, useState } from "react";
import {
  Alert, AlertIcon, AlertTitle, AlertDescription,
  Box, Button, Container, Flex, Heading, HStack,
  Icon, Spinner, Text, Badge,
  useColorModeValue, useToast, Tabs, TabList, Tab,
  TabPanels, TabPanel, useDisclosure,
  Table, Thead, Tbody, Tr, Th, Td, IconButton, Tooltip,
  CloseButton,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiFileText, FiClock, FiEdit2, FiLock, FiAlertTriangle } from "react-icons/fi";
import { documentsService } from "../services/documents.services";
import { extractErrorMessage } from "../services/api.services";
import { LifecycleManageModal } from "../components/LifecycleManageModal";
import { LifecycleStepper } from "../components/LifecycleStepper";
import type { AiStatus } from "../components/LifecycleStepper";
import type { LifecycleStatus } from "../types/notifications";
import {
  computeEffectiveStatus,
  isExpiringSoon as checkExpiringSoon,
  isDeadlinePast as checkDeadlinePast,
} from "../utils/lifecycleUtils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface DocumentWithLifecycle {
  id:               string;
  docName:          string;
  format:           string;
  uploadDate:       string;
  status?:          AiStatus;
  lifecycle_status?: LifecycleStatus;
  deadline?:        string | null;
  uploadedBy?:      string;
}

// statusConfig now only carries the color scheme — labels come from i18n at render time
const statusConfig: Record<LifecycleStatus, { scheme: string }> = {
  draft:    { scheme: "gray"   },
  active:   { scheme: "green"  },
  archived: { scheme: "purple" },
  expired:  { scheme: "red"    },
};

// ── Expiring Soon Banner ──────────────────────────────────────────────────────

function ExpiringSoonBanner({ docs }: { docs: DocumentWithLifecycle[] }) {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || docs.length === 0) return null;

  return (
    <Alert
      status="warning"
      borderRadius="xl"
      mb={4}
      alignItems="flex-start"
      flexWrap="wrap"
      gap={2}
    >
      <AlertIcon as={FiAlertTriangle} mt={0.5} />
      <Box flex={1}>
        <AlertTitle fontSize="sm">
          {t("workflows.banner.expiringSoon", { count: docs.length })}
        </AlertTitle>
        <AlertDescription fontSize="xs" mt={0.5}>
          {docs.map(d => (
            <Text key={d.id} as="span" me={3} fontWeight="medium">
              {d.docName}
              {d.deadline && (
                <Text as="span" fontWeight="normal" color="orange.700">
                  {" "}
                  {t("workflows.banner.due", {
                    date: new Date(d.deadline).toLocaleDateString(undefined, {
                      day: "2-digit", month: "short", year: "numeric",
                    }),
                  })}
                </Text>
              )}
            </Text>
          ))}
        </AlertDescription>
      </Box>
      <CloseButton onClick={() => setDismissed(true)} alignSelf="flex-start" />
    </Alert>
  );
}

// ── Lifecycle panel ───────────────────────────────────────────────────────────

function LifecyclePanel({ doc }: { doc: DocumentWithLifecycle | null }) {
  const { t } = useTranslation();
  const cardBg    = useColorModeValue("white",    "gray.800");
  const borderClr = useColorModeValue("gray.200", "gray.700");
  const muted     = useColorModeValue("gray.400", "gray.500");

  const isHighConfidence = doc?.status === "analyzed";
  const aiStatus         = doc?.status ?? "uploaded";

  // Use shared helpers — same logic as list badge
  const expiringSoon = checkExpiringSoon(doc?.lifecycle_status, doc?.deadline);
  const deadlinePast = checkDeadlinePast(doc?.lifecycle_status, doc?.deadline);
  const effectiveStatus = computeEffectiveStatus(doc?.lifecycle_status, doc?.deadline);

  return (
    <Box
      bg={cardBg} border="1px solid" borderColor={borderClr}
      borderRadius="xl" p={{ base: 4, md: 5 }} mb={6} shadow="sm" minH="110px"
    >
      <Flex justify="space-between" align="center" mb={4}>
        <HStack spacing={2}>
          <Icon as={FiFileText} color={doc ? "brand.400" : muted} boxSize={4} />
          {doc ? (
            <Text fontWeight="semibold" fontSize="sm">{doc.docName}</Text>
          ) : (
            <Text fontSize="sm" color={muted} fontStyle="italic">
              {t("workflows.panel.selectPrompt")}
            </Text>
          )}
        </HStack>

        {doc?.status && (
          <Tooltip
            label={isHighConfidence
              ? t("workflows.panel.highConfidenceTooltip")
              : t("workflows.panel.lowConfidenceTooltip")}
            fontSize="xs" hasArrow placement="top"
          >
            <Badge
              colorScheme={isHighConfidence ? "blue" : "yellow"}
              variant="subtle" fontSize="9px" borderRadius="full" px={2}
              cursor="help"
            >
              {isHighConfidence ? t("workflows.panel.highConfidenceBadge") : t("workflows.panel.toVerifyBadge")}
            </Badge>
          </Tooltip>
        )}
      </Flex>

      {/* Pass effectiveStatus so stepper matches the badge */}
      <LifecycleStepper
        aiStatus={aiStatus}
        status={effectiveStatus}
        isHighConfidence={isHighConfidence}
        deadline={doc?.deadline}
        disabled={!doc}
      />

      {doc && (expiringSoon || deadlinePast) && doc.deadline && (
        <HStack mt={3} spacing={1}>
          <Icon as={FiClock} boxSize={3} color={deadlinePast ? "red.400" : "orange.400"} />
          <Text fontSize="xs" color={deadlinePast ? "red.500" : "orange.500"} fontWeight="semibold">
            {t("workflows.panel.deadlineLabel")}{" "}
            {new Date(doc.deadline).toLocaleDateString(undefined, {
              day: "2-digit", month: "long", year: "numeric",
            })}{" "}
            · {deadlinePast ? t("workflows.panel.deadlinePast") : t("workflows.panel.expiringSoon")}
          </Text>
        </HStack>
      )}
    </Box>
  );
}

// ── Document row ──────────────────────────────────────────────────────────────

function DocRow({
  doc, isSelected, onSelect, onManage,
}: {
  doc:        DocumentWithLifecycle;
  isSelected: boolean;
  onSelect:   () => void;
  onManage:   (doc: DocumentWithLifecycle) => void;
}) {
  const { t } = useTranslation();
  const hoverBg     = useColorModeValue("gray.50",  "gray.750");
  const selectedBg  = useColorModeValue("brand.50", "gray.700");
  const mutedColor  = useColorModeValue("gray.500", "gray.400");
  const borderColor = useColorModeValue("gray.100", "gray.700");

  // ── FIX 2: use effective status for the badge (same as stepper) ────────────
  const effectiveStatus = computeEffectiveStatus(doc.lifecycle_status, doc.deadline);
  const cfg = statusConfig[effectiveStatus];
  const isDraft = effectiveStatus === "draft";
  const expiringSoon = checkExpiringSoon(doc.lifecycle_status, doc.deadline);

  return (
    <Tr
      bg={isSelected ? selectedBg : undefined}
      _hover={{ bg: isSelected ? selectedBg : hoverBg }}
      cursor="pointer" transition="background 0.15s"
      borderBottom="1px solid" borderColor={borderColor}
      onClick={onSelect}
    >
      <Td py={3} pe={2}>
        <HStack spacing={2}>
          <Icon as={FiFileText} color="brand.400" boxSize={4} flexShrink={0} />
          <Text fontWeight="medium" fontSize="sm" noOfLines={1}>{doc.docName}</Text>
          {isDraft && (
            <Tooltip label={t("workflows.row.draftTooltip")} fontSize="xs" hasArrow placement="top">
              <span>
                <Icon as={FiLock} boxSize={3} color={mutedColor} flexShrink={0} cursor="help" />
              </span>
            </Tooltip>
          )}
        </HStack>
      </Td>

      <Td py={3} px={2}>
        <Text fontSize="xs" color={mutedColor} fontWeight="medium">
          {doc.format.toUpperCase()}
        </Text>
      </Td>

      <Td py={3} px={2}>
        {/* FIX 1: show "Expiring" badge when expiring soon */}
        {expiringSoon ? (
          <Badge colorScheme="orange" borderRadius="full" fontSize="10px">
            {t("workflows.row.expiringBadge")}
          </Badge>
        ) : (
          <Badge colorScheme={cfg.scheme} borderRadius="full" fontSize="10px">
            {t(`workflows.status.${effectiveStatus}`)}
          </Badge>
        )}
      </Td>

      <Td py={3} px={2}>
        {doc.deadline ? (
          <HStack spacing={1}>
            <Icon as={FiClock} boxSize={3} color={expiringSoon ? "orange.400" : mutedColor} />
            <Text
              fontSize="xs"
              color={expiringSoon ? "orange.500" : mutedColor}
              fontWeight={expiringSoon ? "semibold" : "normal"}
            >
              {new Date(doc.deadline).toLocaleDateString()}
            </Text>
          </HStack>
        ) : (
          <Text fontSize="xs" color={mutedColor}>—</Text>
        )}
      </Td>

      <Td py={3} px={2}>
        <Text fontSize="xs" color={mutedColor}>
          {new Date(doc.uploadDate).toLocaleDateString()}
        </Text>
      </Td>

      <Td py={3} ps={2} pe={3} textAlign="end">
        <IconButton
          aria-label={t("workflows.row.manageLifecycle")}
          icon={<Icon as={FiEdit2} />}
          size="xs" variant="ghost" colorScheme="brand"
          onClick={e => { e.stopPropagation(); onManage(doc); }}
        />
      </Td>
    </Tr>
  );
}

// ── Doc table ─────────────────────────────────────────────────────────────────

function DocTable({
  docs, selectedId, onSelect, onManage,
}: {
  docs:       DocumentWithLifecycle[];
  selectedId: string | null;
  onSelect:   (doc: DocumentWithLifecycle) => void;
  onManage:   (doc: DocumentWithLifecycle) => void;
}) {
  const { t } = useTranslation();
  const headerBg  = useColorModeValue("gray.50",  "gray.800");
  const borderClr = useColorModeValue("gray.200", "gray.700");
  const muted     = useColorModeValue("gray.500", "gray.400");

  if (docs.length === 0) {
    return (
      <Flex py={16} align="center" justify="center" direction="column" gap={2}>
        <Icon as={FiFileText} boxSize={8} color="gray.300" />
        <Text fontSize="sm" color={muted}>{t("workflows.table.empty")}</Text>
      </Flex>
    );
  }

  return (
    <Box border="1px solid" borderColor={borderClr} borderRadius="xl" overflow="hidden">
      <Table size="sm" variant="unstyled">
        <Thead bg={headerBg}>
          <Tr>
            <Th py={3} pe={2} fontSize="10px" color={muted} textTransform="uppercase" letterSpacing="wider">{t("workflows.table.columns.name")}</Th>
            <Th py={3} px={2} fontSize="10px" color={muted} textTransform="uppercase" letterSpacing="wider">{t("workflows.table.columns.format")}</Th>
            <Th py={3} px={2} fontSize="10px" color={muted} textTransform="uppercase" letterSpacing="wider">{t("workflows.table.columns.status")}</Th>
            <Th py={3} px={2} fontSize="10px" color={muted} textTransform="uppercase" letterSpacing="wider">{t("workflows.table.columns.deadline")}</Th>
            <Th py={3} px={2} fontSize="10px" color={muted} textTransform="uppercase" letterSpacing="wider">{t("workflows.table.columns.uploaded")}</Th>
            <Th py={3} ps={2} pe={3} />
          </Tr>
        </Thead>
        <Tbody>
          {docs.map(doc => (
            <DocRow
              key={doc.id} doc={doc}
              isSelected={selectedId === doc.id}
              onSelect={() => onSelect(doc)}
              onManage={onManage}
            />
          ))}
        </Tbody>
      </Table>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function WorkflowsPage() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const toast    = useToast();
  const bg       = useColorModeValue("gray.50", "gray.900");

  const [docs,        setDocs]        = useState<DocumentWithLifecycle[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [tabIdx,      setTabIdx]      = useState(0);
  const [selectedDoc, setSelectedDoc] = useState<DocumentWithLifecycle | null>(null);
  const [manageDoc,   setManageDoc]   = useState<DocumentWithLifecycle | null>(null);

  const modalDisc = useDisclosure();

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentsService.list(0, 200);
      setDocs(res.documents as unknown as DocumentWithLifecycle[]);
    } catch (err) {
      toast({ title: extractErrorMessage(err, t("errors.serverError")), status: "error", duration: 3000 });
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => { void fetchDocs(); }, [fetchDocs]);

  // Keep selected doc in sync after edits
  useEffect(() => {
    if (!selectedDoc) return;
    const fresh = docs.find(d => d.id === selectedDoc.id);
    if (fresh) setSelectedDoc(fresh);
  }, [docs]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleManage = (doc: DocumentWithLifecycle) => {
    setManageDoc(doc);
    modalDisc.onOpen();
  };

  const handleSelect = (doc: DocumentWithLifecycle) => {
    setSelectedDoc(prev => prev?.id === doc.id ? null : doc);
  };

  // ── FIX 2: filter tabs using effective status (not raw DB status) ──────────
  const byEffectiveStatus = (s: LifecycleStatus) =>
    docs.filter(d => computeEffectiveStatus(d.lifecycle_status, d.deadline) === s);

  const draft    = byEffectiveStatus("draft");
  const active   = byEffectiveStatus("active");
  const archived = byEffectiveStatus("archived");
  const expired  = byEffectiveStatus("expired");

  // FIX 1: expiring = active docs whose deadline is within 7 days
  const expiringSoon = docs.filter(d => checkExpiringSoon(d.lifecycle_status, d.deadline));

  const tabs = [
    { label: t("workflows.tabs.all",      { count: docs.length        }), docs               },
    { label: t("workflows.tabs.draft",    { count: draft.length       }), docs: draft        },
    { label: t("workflows.tabs.active",   { count: active.length      }), docs: active       },
    { label: t("workflows.tabs.expiring", { count: expiringSoon.length}), docs: expiringSoon },
    { label: t("workflows.tabs.archived", { count: archived.length    }), docs: archived     },
    { label: t("workflows.tabs.expired",  { count: expired.length     }), docs: expired      },
  ];

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="100%" px={{ base: 3, sm: 4, md: 6 }} py={{ base: 4, md: 6 }}>

        <Flex align="center" justify="space-between" mb={6} wrap="wrap" gap={3}>
          <Box>
            <Heading size="md">{t("workflows.title")}</Heading>
            <Text fontSize="sm" color="gray.500" mt={1}>{t("workflows.subtitle")}</Text>
          </Box>
          <Button size="sm" colorScheme="brand" leftIcon={<Icon as={FiFileText} />}
            onClick={() => navigate("/documents")}>
            {t("workflows.goToDocuments")}
          </Button>
        </Flex>

        {/* FIX 1: High-priority expiring-soon banner — always visible above the fold */}
        <ExpiringSoonBanner docs={expiringSoon} />

        <LifecyclePanel doc={selectedDoc} />

        {loading ? (
          <Flex justify="center" align="center" py={20} gap={3}>
            <Spinner color="brand.400" />
            <Text color="gray.500">{t("common.loading")}</Text>
          </Flex>
        ) : (
          <Tabs index={tabIdx} onChange={setTabIdx} variant="soft-rounded" colorScheme="brand" size="sm">
            <TabList gap={1} flexWrap="wrap" mb={4}>
              {tabs.map((tab, i) => (
                // FIX 1: highlight the Expiring tab with orange when there are expiring docs
                <Tab
                  key={i}
                  fontSize="xs"
                  color={i === 3 && expiringSoon.length > 0 ? "orange.500" : undefined}
                >
                  {tab.label}
                </Tab>
              ))}
            </TabList>
            <TabPanels>
              {tabs.map((tab, i) => (
                <TabPanel key={i} px={0} pt={0}>
                  <DocTable
                    docs={tab.docs}
                    selectedId={selectedDoc?.id ?? null}
                    onSelect={handleSelect}
                    onManage={handleManage}
                  />
                </TabPanel>
              ))}
            </TabPanels>
          </Tabs>
        )}
      </Container>

      <LifecycleManageModal
        isOpen={modalDisc.isOpen}
        onClose={modalDisc.onClose}
        documentId={manageDoc?.id ?? null}
        docName={manageDoc?.docName ?? ""}
        currentStatus={manageDoc?.lifecycle_status ?? "draft"}
        currentDeadline={manageDoc?.deadline ?? null}
        aiStatus={manageDoc?.status ?? "uploaded"}
        onUpdated={fetchDocs}
      />
    </Box>
  );
}