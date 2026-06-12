// src/pages/WorkflowTemplates.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box, Button, Container, Flex, Heading, HStack,
  Icon, IconButton, Input, NumberInput, NumberInputField,
  SimpleGrid, Spinner, Tag, Text, Textarea, VStack,
  useColorModeValue, useDisclosure, useToast,
  AlertDialog, AlertDialogBody, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay,
  Modal, ModalBody, ModalCloseButton, ModalContent,
  ModalFooter, ModalHeader, ModalOverlay, Badge,
  Divider,
} from "@chakra-ui/react";
import { AddIcon, DeleteIcon, EditIcon } from "@chakra-ui/icons";
import { FiList, FiLock } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { workflowTemplatesService } from "../services/workflow.service";
import { extractErrorMessage } from "../services/api.services";
import { useAuth } from "../context/AuthContext";
import type {
  WorkflowTemplate,
  StepTemplateCreate,
  TemplateCreatePayload,
} from "../types/workflow";

// ── Step row inside the form ──────────────────────────────────────────────────
function StepRow({
  index, step, onChange, onRemove, canRemove,
}: {
  index: number;
  step: StepTemplateCreate;
  onChange: (s: StepTemplateCreate) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const { t }  = useTranslation();
  const border = useColorModeValue("gray.200", "gray.600");

  return (
    <HStack
      align="flex-start" spacing={3} p={3}
      border="1px solid" borderColor={border} borderRadius="lg"
    >
      <Flex
        w="24px" h="24px" borderRadius="full" bg="brand.400"
        color="white" align="center" justify="center"
        fontSize="xs" fontWeight="bold" flexShrink={0} mt={2}
      >
        {index + 1}
      </Flex>
      <Box flex={1}>
        <Input
          size="sm" mb={2}
          placeholder={t("templates.form.stepNamePlaceholder")}
          value={step.name}
          onChange={e => onChange({ ...step, name: e.target.value })}
        />
        <HStack>
          <Text fontSize="xs" color="gray.500" whiteSpace="nowrap">
            {t("templates.form.deadlineDays")}:
          </Text>
          <NumberInput
            size="sm" min={1} max={365} maxW="80px"
            value={step.deadline_days}
            onChange={(_, v) => onChange({ ...step, deadline_days: v || 1 })}
          >
            <NumberInputField />
          </NumberInput>
        </HStack>
      </Box>
      {canRemove && (
        <IconButton
          aria-label="Remove step"
          icon={<DeleteIcon />}
          size="xs" variant="ghost"
          colorScheme="red" mt={2}
          onClick={onRemove}
        />
      )}
    </HStack>
  );
}

// ── Create / Edit modal ───────────────────────────────────────────────────────
function TemplateModal({
  isOpen, onClose, editing, onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  editing: WorkflowTemplate | null;
  onSaved: () => void;
}) {
  const { t }   = useTranslation();
  const toast   = useToast();
  const [name,  setName]  = useState("");
  const [desc,  setDesc]  = useState("");
  const [steps, setSteps] = useState<StepTemplateCreate[]>([
    { step_order: 0, name: "", deadline_days: 3 },
  ]);
  const [saving, setSaving] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setDesc(editing.description ?? "");
      setSteps(
        editing.steps.map(s => ({
          step_order:    s.step_order,
          name:          s.name,
          deadline_days: s.deadline_days,
        }))
      );
    } else {
      setName(""); setDesc("");
      setSteps([{ step_order: 0, name: "", deadline_days: 3 }]);
    }
  }, [editing, isOpen]);

  const addStep = () =>
    setSteps(prev => [
      ...prev,
      { step_order: prev.length, name: "", deadline_days: 3 },
    ]);

  const updateStep = (i: number, s: StepTemplateCreate) =>
    setSteps(prev => prev.map((x, idx) => (idx === i ? s : x)));

  const removeStep = (i: number) =>
    setSteps(prev =>
      prev.filter((_, idx) => idx !== i).map((s, idx) => ({ ...s, step_order: idx }))
    );

  const handleSave = async () => {
    if (!name.trim()) return;
    if (steps.some(s => !s.name.trim())) {
      toast({ title: t("templates.form.stepName") + " required", status: "warning" });
      return;
    }
    setSaving(true);
    const payload: TemplateCreatePayload = {
      name: name.trim(),
      description: desc.trim() || undefined,
      steps: steps.map((s, i) => ({ ...s, step_order: i })),
    };
    try {
      if (editing) {
        await workflowTemplatesService.update(editing.id, payload);
        toast({ title: t("templates.form.updateSuccess"), status: "success", duration: 2000 });
      } else {
        await workflowTemplatesService.create(payload);
        toast({ title: t("templates.form.createSuccess"), status: "success", duration: 2000 });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("templates.form.failed")),
        status: "error", duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {editing ? t("templates.form.editTitle") : t("templates.form.createTitle")}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={4} align="stretch">
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>
                {t("templates.form.name")} *
              </Text>
              <Input
                placeholder={t("templates.form.namePlaceholder")}
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </Box>
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={1}>
                {t("templates.form.description")}
              </Text>
              <Textarea
                placeholder={t("templates.form.descriptionPlaceholder")}
                value={desc}
                onChange={e => setDesc(e.target.value)}
                rows={2} resize="none"
              />
            </Box>
            <Divider />
            <Box>
              <Flex justify="space-between" align="center" mb={3}>
                <Text fontSize="sm" fontWeight="medium">
                  {t("templates.form.steps")}
                </Text>
                <Button
                  size="xs" leftIcon={<AddIcon />}
                  onClick={addStep} variant="outline"
                >
                  {t("templates.form.addStep")}
                </Button>
              </Flex>
              <VStack spacing={2} align="stretch">
                {steps.map((s, i) => (
                  <StepRow
                    key={i} index={i} step={s}
                    onChange={v => updateStep(i, v)}
                    onRemove={() => removeStep(i)}
                    canRemove={steps.length > 1}
                  />
                ))}
              </VStack>
            </Box>
          </VStack>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
          <Button
            colorScheme="brand" isLoading={saving}
            isDisabled={!name.trim()}
            onClick={handleSave}
          >
            {t("templates.form.saveTemplate")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

// ── Template card ─────────────────────────────────────────────────────────────
function TemplateCard({
  tpl, isAdmin, onEdit, onDeactivate, onUse,
}: {
  tpl: WorkflowTemplate;
  isAdmin: boolean;
  onEdit: () => void;
  onDeactivate: () => void;
  onUse: () => void;
}) {
  const { t }      = useTranslation();
  const bg         = useColorModeValue("white",    "gray.800");
  const border     = useColorModeValue("gray.200", "gray.700");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const stepBg     = useColorModeValue("brand.50", "brand.900");

  return (
    <Box
      bg={bg} border="1px solid" borderColor={border}
      borderRadius="xl" p={4} shadow="sm"
    >
      {/* Header */}
      <Flex justify="space-between" align="flex-start" mb={2}>
        <Text fontWeight="semibold" fontSize="sm" noOfLines={1}>
          {tpl.name}
        </Text>
        <Badge
          colorScheme={tpl.is_active ? "green" : "gray"}
          borderRadius="full" fontSize="xs"
        >
          {tpl.is_active ? t("templates.active") : t("templates.inactive")}
        </Badge>
      </Flex>

      {/* Description */}
      {tpl.description && (
        <Text fontSize="xs" color={mutedColor} noOfLines={2} mb={3}>
          {tpl.description}
        </Text>
      )}

      {/* Steps */}
      <VStack spacing={1} align="stretch" mb={3}>
        {tpl.steps.map((s, i) => (
          <HStack key={i} px={2} py={1} bg={stepBg} borderRadius="md" spacing={2}>
            <Flex
              w="18px" h="18px" borderRadius="full" bg="brand.400"
              color="white" align="center" justify="center"
              fontSize="10px" fontWeight="bold" flexShrink={0}
            >
              {i + 1}
            </Flex>
            <Text fontSize="xs" flex={1} noOfLines={1}>{s.name}</Text>
            <Tag size="sm" colorScheme="gray" fontSize="10px">
              {s.deadline_days}d
            </Tag>
          </HStack>
        ))}
      </VStack>

      {/* Actions */}
      <HStack spacing={2} pt={1}>
        <Button
          size="xs" colorScheme="brand" flex={1}
          onClick={onUse}
        >
          {t("templates.useTemplate")}
        </Button>
        {isAdmin && (
          <>
            <IconButton
              aria-label="Edit"
              icon={<EditIcon />}
              size="xs" variant="outline"
              onClick={onEdit}
            />
            <IconButton
              aria-label="Deactivate"
              icon={<DeleteIcon />}
              size="xs" variant="outline"
              colorScheme="red"
              isDisabled={!tpl.is_active}
              onClick={onDeactivate}
            />
          </>
        )}
      </HStack>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function WorkflowTemplatesPage() {
  const { t }     = useTranslation();
  const navigate  = useNavigate();
  const toast     = useToast();
  const { isAdmin } = useAuth();
  const bg        = useColorModeValue("gray.50", "gray.900");

  const [templates,  setTemplates]  = useState<WorkflowTemplate[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [editing,    setEditing]    = useState<WorkflowTemplate | null>(null);
  const [toDeactivate, setToDeactivate] = useState<WorkflowTemplate | null>(null);

  const modalDisc   = useDisclosure();
  const confirmDisc = useDisclosure();
  const cancelRef   = useRef<HTMLButtonElement>(null);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workflowTemplatesService.list({ limit: 50 });
      setTemplates(res.items);
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error", duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => { void fetchTemplates(); }, [fetchTemplates]);

  const openCreate = () => { setEditing(null); modalDisc.onOpen(); };
  const openEdit   = (tpl: WorkflowTemplate) => { setEditing(tpl); modalDisc.onOpen(); };

  const confirmDeactivate = async () => {
    if (!toDeactivate) return;
    try {
      await workflowTemplatesService.deactivate(toDeactivate.id);
      toast({ title: t("templates.deactivateSuccess"), status: "success", duration: 2000 });
      void fetchTemplates();
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error",
      });
    } finally {
      confirmDisc.onClose();
      setToDeactivate(null);
    }
  };

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="100%" px={{ base: 3, sm: 4, md: 6 }} py={{ base: 4, md: 6 }}>

        {/* Header */}
        <Flex align="center" justify="space-between" mb={2} wrap="wrap" gap={3}>
          <Box>
            <HStack>
              <Heading size="md">{t("templates.title")}</Heading>
              {!isAdmin && <Icon as={FiLock} color="gray.400" boxSize={4} />}
            </HStack>
            <Text fontSize="sm" color="gray.500" mt={1}>
              {t("templates.subtitle")}
            </Text>
          </Box>
          <HStack>
            <Button
              size="sm" variant="outline"
              leftIcon={<Icon as={FiList} />}
              onClick={() => navigate("/workflows")}
            >
              {t("workflows.title")}
            </Button>
            {isAdmin && (
              <Button
                size="sm" colorScheme="brand"
                leftIcon={<AddIcon />}
                onClick={openCreate}
              >
                {t("templates.newTemplate")}
              </Button>
            )}
          </HStack>
        </Flex>

        {/* Content */}
        {loading ? (
          <Flex justify="center" align="center" py={20} gap={3}>
            <Spinner color="brand.400" />
            <Text color="gray.500">{t("common.loading")}</Text>
          </Flex>
        ) : templates.length === 0 ? (
          <VStack py={20} spacing={3}>
            <Icon as={FiList} boxSize={10} color="gray.300" />
            <Text fontWeight="semibold" color="gray.500">
              {t("templates.noTemplates")}
            </Text>
            <Text fontSize="sm" color="gray.400" textAlign="center" maxW="340px">
              {t("templates.noTemplatesDesc")}
            </Text>
            {isAdmin && (
              <Button mt={2} colorScheme="brand" size="sm" onClick={openCreate}>
                {t("templates.newTemplate")}
              </Button>
            )}
          </VStack>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4} mt={4}>
            {templates.map(tpl => (
              <TemplateCard
                key={tpl.id} tpl={tpl} isAdmin={isAdmin}
                onEdit={() => openEdit(tpl)}
                onDeactivate={() => {
                  setToDeactivate(tpl);
                  confirmDisc.onOpen();
                }}
                onUse={() => navigate("/workflows/templates")}
              />
            ))}
          </SimpleGrid>
        )}
      </Container>

      {/* Create / Edit modal */}
      <TemplateModal
        isOpen={modalDisc.isOpen}
        onClose={modalDisc.onClose}
        editing={editing}
        onSaved={fetchTemplates}
      />

      {/* Deactivate confirm dialog */}
      <AlertDialog
        isOpen={confirmDisc.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={confirmDisc.onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>{t("templates.deactivate")}</AlertDialogHeader>
            <AlertDialogBody>{t("templates.deactivateConfirm")}</AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelRef} onClick={confirmDisc.onClose}>
                {t("common.cancel")}
              </Button>
              <Button colorScheme="red" onClick={confirmDeactivate}>
                {t("templates.deactivate")}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}