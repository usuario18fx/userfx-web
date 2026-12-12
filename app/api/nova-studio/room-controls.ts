export const NOVA_ROOM_CONTROLS = `
<style>
  #screen-studio .control-rail {
    top: auto;
    bottom: 14px;
    left: 50%;
    right: auto;
    flex-direction: row;
    gap: 4px;
    padding: 5px;
    transform: translateX(-50%);
  }

  #screen-studio .control-rail .rail-btn {
    width: clamp(34px, 9vw, 42px);
    height: 40px;
  }

  #screen-studio .mode-dial {
    left: auto;
    right: clamp(18px, 3.5vw, 48px);
    top: 49%;
    bottom: auto;
    transform: translateY(-50%);
    width: clamp(126px, 15vw, 186px);
    height: auto;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 6px;
  }

  #screen-studio .mode-dial .mode-node {
    width: 100%;
    min-height: 42px;
    padding: 5px 8px;
    text-align: left;
  }

  #screen-studio .mode-dial .core-launch {
    width: 100%;
    height: auto;
    min-height: 44px;
    flex-direction: row;
    gap: 5px;
    padding: 5px;
  }

  #screen-studio .mode-dial .core-title { max-width: none; }
  #screen-studio .mode-dial .core-arrow { margin: 0; }
  #screen-studio .mode-hint { display: none; }
  #screen-studio .camera-bottom-caption { bottom: 68px; }

  @media (max-width: 620px) {
    #screen-studio .mode-dial { right: 18px; width: 126px; }
  }

  @media (max-height: 480px) {
    #screen-studio .mode-dial {
      top: auto;
      bottom: 64px;
      transform: none;
      width: 138px;
    }
    #screen-studio .mode-dial .mode-node { min-height: 30px; }
    #screen-studio .mode-dial .core-launch { min-height: 34px; }
  }
</style>
<script>
  {
    const dial = document.querySelector('#screen-studio .mode-dial');
    const launch = dial?.querySelector('#coreLaunch');
    if (launch) dial.append(launch);
  }
</script>
`;
