export const COMMAND_CENTER_LAYOUT = `
<style>
  #app #screen-command .command-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(12rem, 24rem) auto;
    align-items: center;
    padding: 12px 20px !important;
  }

  #app #screen-command .command-head .search-box {
    min-width: 0;
    width: 100%;
    max-width: none;
    justify-self: end;
  }

  #app #screen-command .command-body {
    grid-template-columns: clamp(11rem, 17vw, 14rem) minmax(0, 1fr) !important;
    padding-top: 10px;
  }

  #app #screen-command .command-main-head {
    align-items: center;
    padding: 0 0 8px;
    margin-bottom: 4px !important;
  }

  #app #screen-command .command-rail {
    flex-direction: column;
    overflow: hidden auto;
  }

  #app #screen-command .command-rail .rail-cat {
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    height: auto;
    flex-shrink: 0;
    line-height: 1.35 !important;
    white-space: normal;
  }

  #app #screen-command .command-rail .rail-cat:has(.num) {
    grid-template-columns: auto minmax(0, 1fr);
  }

  #app #screen-command .fxz-panel {
    max-width: none;
  }

  #app #screen-command .param-grid {
    padding-right: 5px;
  }

  .prem-dock[data-command-camera] {
    display: none;
  }

  #screen-command .prem-dock[data-command-camera]:not([hidden]) {
    display: flex;
    position: static;
    gap: 6px;
    flex-wrap: wrap;
    width: fit-content;
    max-width: 100%;
    margin: 0 0 6px;
  }

  #screen-command .fxz-panel .prem-dock button {
    max-width: 100%;
  }

  #screen-command .fxz-panel .prem-dock button.on {
    background: #fff;
    color: #0a0e12;
    border-color: #fff;
  }

  @media (min-width: 651px) and (max-width: 1000px) {
    #app #screen-command .command-head .search-box {
      grid-column: 2 / -1;
      grid-row: 2;
      max-width: 24rem;
    }
    #app #screen-command .command-head > .text-action {
      grid-column: 4;
      grid-row: 1;
    }
  }

  @media (max-width: 650px) {
    #app #screen-command .command-head {
      grid-template-columns: auto minmax(0, 1fr) auto;
      padding: 7px !important;
    }
    #app #screen-command .command-head .search-box {
      grid-row: 2;
      grid-column: 1 / -1;
    }
    #app #screen-command .command-head > .text-action {
      grid-row: 1;
      grid-column: 3;
    }
    #app #screen-command .command-rail {
      flex-direction: row;
      overflow: auto hidden;
    }
    #app #screen-command .command-rail .rail-cat {
      width: auto;
      white-space: nowrap;
    }
  }
</style>
<script>
  (function () {
    const dock = document.querySelector('.prem-dock');
    if (!dock) return;
    dock.dataset.commandCamera = '';

    const originalRenderMain = renderMain;
    renderMain = function () {
      const result = originalRenderMain.apply(this, arguments);
      const cameraPreview = document.querySelector('#screen-command .fxz-video');
      if (cameraPreview) cameraPreview.before(dock);
      return result;
    };

    if (document.getElementById('screen-command').classList.contains('active')) {
      renderMain();
    }
  })();
</script>
`;
