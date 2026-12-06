.DEFAULT_GOAL := menu

.PHONY: menu web desktop desktop-build desktop-packages android ios

menu:
	@clear
	@echo "=================================="
	@echo "          CLIMA G"
	@echo "        BUILD CENTER"
	@echo "=================================="
	@echo
	@echo "  1) Web"
	@echo "  2) Clima G Desktop (Python)"
	@echo "  3) Android"
	@echo "  4) iOS Jailbreak (Theos)"
	@echo
	@printf "Elegí una plataforma [1-4]: "
	@read choice; \
	case "$$choice" in \
		1) $(MAKE) web ;; \
		2) $(MAKE) desktop ;; \
		3) $(MAKE) android ;; \
		4) $(MAKE) ios ;; \
		*) echo "Opción no válida." ;; \
	esac

web:
	@echo "Plataforma seleccionada: Web"
	@echo "Pendiente de configurar."

desktop:
	@echo "Iniciando Clima G Desktop..."
	@cd "clima en python" && PYTHONPATH=src python3 -m clima_g.app

desktop-build:
	@cd "clima en python" && python3 packaging/build.py --build-only

desktop-packages:
	@cd "clima en python" && python3 packaging/build.py

android:
	@echo "Plataforma seleccionada: Android"
	@echo "Pendiente de configurar."

ios:
	@echo "Plataforma seleccionada: iOS Jailbreak"
	@echo "Pendiente de configurar."
