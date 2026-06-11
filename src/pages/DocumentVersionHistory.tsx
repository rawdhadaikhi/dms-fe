// pages/DocumentVersionHistoryPage.tsx
// Fixes:
//   Issue 6: content alignment — removed double padding (page px + component px)
//   Wires: activeFilter / setFilter props to VersionSidebar

import { useEffect, useState } from "react";
import {
  Box, Flex, Text, Spinner,
  useColorModeValue, useDisclosure,
} from "@chakra-ui/react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import VersionToolbar        from "../components/versionHistory/VersionToolbar";
import VersionSidebar        from "../components/versionHistory/VersionSidebar";
import DocumentDiffPreview   from "../components/versionHistory/DocumentDiffPreview";
import { useVersionHistory } from "../hooks/useVersionHistory";
import { documentsService }  from "../services/documents.services";

export default function DocumentVersionHistoryPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t }    = useTranslation();

  const { isOpen: isSidebarOpen, onOpen: openSidebar, onClose: closeSidebar } = useDisclosure();

  const pageBg     = useColorModeValue("gray.50",  "gray.900");
  const mutedColor = useColorModeValue("gray.500", "gray.400");

  const [docName, setDocName] = useState("document");
  useEffect(() => {
    if (!id) return;
    documentsService
      .get(id)
      .then((doc) => setDocName(doc.docName ?? "document"))
      .catch(() => {});
  }, [id]);

  const {
    filteredGroups,
    selectedVersion,
    selectedId,
    loading,
    detailLoading,
    contentLoading,
    versionContent,
    showDiff,
    restoredId,
    activeFilter,
    setFilter,
    selectVersion,
    toggleDiff,
    restoreVersion,
    deleteVersion,
    renameVersion,
  } = useVersionHistory(id ?? "");

  const handleSelect = (vid: string) => {
    selectVersion(vid);
    closeSidebar();
  };

  if (loading) {
    return (
      <Flex h="100%" align="center" justify="center" gap={3} bg={pageBg}>
        <Spinner size="md" color="blue.500" aria-label={t("common.loading", "Loading...")} />
        <Text fontSize="sm" color={mutedColor}>
          {t("common.loading", "Loading...")}
        </Text>
      </Flex>
    );
  }

  return (
    <Flex direction="column" h="100%" overflow="hidden" bg={pageBg}>

      <VersionToolbar
        docName={docName}
        selectedVersion={selectedVersion}
        onBack={() => navigate(`/documents/${id}`)}
        onRestore={restoreVersion}
        onOpenSidebar={openSidebar}
        isSidebarOpen={isSidebarOpen}
      />

      <Flex flex={1} overflow="hidden" minH={0}>

        {/*
          Issue 6 fix: removed px from this Box entirely.
          DocumentDiffPreview owns its own internal padding (px={{ base:4, sm:6, md:10 }}).
          Having padding on BOTH the container and the component caused the
          content to be indented twice relative to the title, breaking alignment.
          Now the container is edge-to-edge and the component handles its own spacing.
        */}
        <Box
          flex={1}
          overflowY="auto"
          bg={pageBg}
          position="relative"
          minW={0}
        >
          {detailLoading && (
            <Flex
              position="absolute"
              inset={0}
              align="center"
              justify="center"
              bg="blackAlpha.100"
              zIndex={1}
            >
              <Spinner
                size="md"
                color="blue.500"
                aria-label={t("common.loadingDetail", "Loading version...")}
              />
            </Flex>
          )}

          <DocumentDiffPreview
            version={selectedVersion}
            showDiff={showDiff}
            plainContent={versionContent}
            contentLoading={contentLoading}
          />
        </Box>

        <VersionSidebar
          groups={filteredGroups}
          selectedId={selectedId}
          showDiff={showDiff}
          restoredId={restoredId}
          activeFilter={activeFilter}
          onFilterChange={setFilter}
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
          onSelect={handleSelect}
          onRestore={restoreVersion}
          onDelete={deleteVersion}
          onRename={renameVersion}
          onToggleDiff={toggleDiff}
        />

      </Flex>
    </Flex>
  );
}