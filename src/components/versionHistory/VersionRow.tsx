import {
  Box, HStack, Text, Badge, Avatar,
  Menu, MenuButton, MenuList, MenuItem,
  IconButton, useColorModeValue,
  Modal, ModalOverlay, ModalContent, ModalHeader,
  ModalBody, ModalFooter, Button, Input,
  useDisclosure,
  ModalCloseButton,
} from "@chakra-ui/react";
import { FiRotateCcw, FiEdit2, FiMoreVertical, FiTrash2 } from "react-icons/fi";
import { useRef, useState, memo } from "react";
import { useTranslation } from "react-i18next";
import type { VersionSummary } from "../../types/versionHistory";
import VersionChangeBadges from "./VersionChangeBadges";

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return (
    date.toLocaleDateString("en-US", { day: "numeric", month: "short" }) +
    ", " +
    date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
  );
}


function getDisplayName(author: VersionSummary["author"]): string {
  if (author.name && author.name.trim()) return author.name.split(" ")[0];
  if (author.email && author.email.trim()) return author.email.split("@")[0];
  return "Unknown";
}

function getAvatarLabel(author: VersionSummary["author"]): string {
  if (author.name && author.name.trim()) return author.name;
  if (author.email && author.email.trim()) return author.email;
  return "?";
}

interface VersionRowProps {
  version: VersionSummary;
  isSelected: boolean;
  isRestored: boolean;
  currentUserId: string | null;
  onSelect: () => void;
  onRestore: () => void;
  onDelete: () => void;
  onRename: (label: string) => void;
}

const VersionRow = memo(function VersionRow({
  version,
  isSelected,
  isRestored,
  onSelect,
  onRestore,
  onDelete,
  onRename,
  currentUserId,
}: VersionRowProps) {
  const { t } = useTranslation();
  const { isOpen: isRenameOpen, onOpen: openRename, onClose: closeRename } = useDisclosure();
  const { isOpen: isDeleteOpen, onOpen: openDelete, onClose: closeDelete } = useDisclosure();

  const [labelInput, setLabelInput] = useState(version.label ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedBg = useColorModeValue("blue.50", "blue.900");
  const hoverBg = useColorModeValue("gray.50", "gray.750");
  const accentBorder = useColorModeValue("blue.400", "blue.400");
  const restoredBg = useColorModeValue("green.50", "green.900");
  const textPrimary = useColorModeValue("gray.800", "gray.100");
  const textSecondary = useColorModeValue("gray.500", "gray.400");
  const currentLabel = useColorModeValue("blue.600", "blue.300");
  const selectedText = useColorModeValue("blue.700", "blue.200");

  const rowBg = isRestored ? restoredBg : isSelected ? selectedBg : "transparent";

  const handleRenameSubmit = () => {
    const trimmed = labelInput.trim();
    if (trimmed) onRename(trimmed);
    closeRename();
  };

  return (
    <>
      <Box
        position="relative"
        px={{ base: 3, md: 4 }}
        py={{ base: 2.5, md: 3 }}
        bg={rowBg}
        borderLeft="2.5px solid"
        borderLeftColor={isSelected ? accentBorder : "transparent"}
        borderRadius="md"
        cursor="pointer"
        transition="background 0.12s"   // ← only animate background, not layout
        _hover={{ bg: isSelected ? selectedBg : hoverBg }}
        onClick={onSelect}
        role="button"
        aria-selected={isSelected}
      >
        {version.isCurrent && (
          <Text fontSize="10px" fontWeight="500" color={currentLabel} mb={0.5}>
            {t("versionHistory.currentVersion", "Current version")}
          </Text>
        )}

        <HStack spacing={1.5} align="center" mb={0.5} flexWrap="wrap">
          <Text
            fontSize="13px"
            fontWeight="500"
            color={isSelected ? selectedText : textPrimary}
            lineHeight={1.3}
          >
            {formatDateTime(version.createdAt)}
          </Text>
          {version.label && (
            <Badge colorScheme="blue" variant="subtle" fontSize="9px" px={1.5} borderRadius="full">
              {version.label}
            </Badge>
          )}
          {version.isAutoSave && (
            <Badge colorScheme="gray" variant="subtle" fontSize="9px" px={1.5} borderRadius="full">
              auto
            </Badge>
          )}
          {isRestored && (
            <Badge colorScheme="green" variant="subtle" fontSize="9px" px={1.5} borderRadius="full">
              restored
            </Badge>
          )}
        </HStack>

        <HStack spacing={1.5} mt={1}>
          <Avatar
            size="2xs"
            name={getAvatarLabel(version.author)}
            bg="blue.400"
            color="white"
            fontSize="8px"
            fontWeight="600"
          />
          <Text fontSize="12px" color={textSecondary}>
            {getDisplayName(version.author)}
          </Text>
        </HStack>

        {!version.isCurrent && (
          <VersionChangeBadges changeCount={version.changeCount} />
        )}

        {isSelected && (
          <Text fontSize="10px" color={textSecondary} mt={1.5}>
            {version.wordCount.toLocaleString()} words ·{" "}
            {version.charCount.toLocaleString()} chars
          </Text>
        )}

        <Box
          position="absolute"
          right={1}
          top={1}
          onClick={(e) => e.stopPropagation()}
        >
          <Menu placement="bottom-end" isLazy strategy="fixed">
            <MenuButton
              as={IconButton}
              icon={<FiMoreVertical size={13} />}
              aria-label={t("common.options", "Options")}
              size="xs"
              variant="ghost"
              colorScheme="gray"
            />
            <MenuList fontSize="sm" minW="170px" zIndex={1500}>
              {!version.isCurrent && (
                <MenuItem
                  icon={<FiRotateCcw size={13} />}
                  onClick={onRestore}
                >
                  {t("versionHistory.restore", "Restore this version")}
                </MenuItem>
              )}
              <MenuItem
                icon={<FiEdit2 size={13} />}
                onClick={() => {
                  setLabelInput(version.label ?? "");
                  openRename();
                }}
              >
                {t("versionHistory.nameVersion", "Name this version")}
              </MenuItem>
              {!version.isCurrent && version.author?.userId === currentUserId && (
                <MenuItem
                  icon={<FiTrash2 size={13} />}
                  color="red.500"
                  onClick={openDelete}
                >
                  {t("versionHistory.delete", "Delete version")}
                </MenuItem>
              )}
            </MenuList>
          </Menu>
        </Box>
      </Box>

      {/* Rename modal */}
      <Modal isOpen={isRenameOpen} onClose={closeRename} initialFocusRef={inputRef} size="sm">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="sm">
            {t("versionHistory.nameVersion", "Name this version")}
          </ModalHeader>
          <ModalBody>
            <Input
              ref={inputRef}
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="e.g. Version finale"
              size="sm"
              onKeyDown={(e) => { if (e.key === "Enter") handleRenameSubmit(); }}
            />
          </ModalBody>
          <ModalFooter gap={2}>
            <Button size="sm" variant="ghost" onClick={closeRename}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              size="sm"
              colorScheme="blue"
              onClick={handleRenameSubmit}
              isDisabled={!labelInput.trim()}
            >
              {t("common.save", "Save")}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      {/* Delete confirm modal */}
      <Modal isOpen={isDeleteOpen} onClose={closeDelete} isCentered size="sm">
        <ModalOverlay />
        <ModalContent mt="80px">
          <ModalHeader fontSize="sm" fontWeight="semibold">
            {t("versionHistory.deleteConfirmTitle", "Delete version")}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text fontSize="sm" color={textSecondary}>
              {t("versionHistory.deleteConfirmBody",
                "Are you sure you want to delete version {{version}}? This action cannot be undone.",
                { version: version.versionNumber }
              )}
            </Text>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button size="sm" variant="ghost" onClick={closeDelete}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              size="sm"
              colorScheme="red"
              onClick={() => {
                onDelete();
                closeDelete();
              }}
            >
              {t("versionHistory.deleteConfirm", "Delete")}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
});

export default VersionRow;