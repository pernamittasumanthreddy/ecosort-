"""Seed canonical waste categories, disposal recommendations, and ML model metadata."""

from __future__ import annotations

import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils.dateparse import parse_datetime

from common.models import ModelVersion
from recommendations.models import DisposalRecommendation
from waste_categories.models import WasteCategory

CATEGORIES_DATA = [
    {
        "name": "Plastic",
        "slug": "plastic",
        "description": (
            "Polyethylene terephthalate (PET), high-density polyethylene (HDPE), "
            "bottles, rigid food containers, and clean packaging films."
        ),
        "color_hex": "#2B6CB0",
        "recyclable": True,
        "image_url": "/images/category-plastic.jpg",
        "display_order": 1,
        "recommendation": {
            "summary": "Separate recyclable rigid plastics from films and multi-layer sachets, rinse residue, and compress bottles before binning.",
            "instructions": [
                "Separate recyclable plastic containers (PET #1, HDPE #2, PP #5) from non-recyclable multi-layer wrappers or foam.",
                "Rinse food, oil, or beverage residue lightly so it does not contaminate paper or other recyclables.",
                "Remove loose pumps or mixed-material caps when local facilities require it, and crush bottles to save bin volume.",
                "Follow your municipal recycling guidelines for plastic bags and flexible films, which often require dedicated drop-off bins.",
            ],
            "recycling_info": "Clean PET bottles and HDPE jugs are shredded, washed, melted into pellets, and remanufactured into textiles, piping, or new containers.",
            "safety_precautions": "Do not place containers that held toxic chemicals, motor oil, or pesticides into household plastic recycling streams.",
            "environmental_benefits": "Recycling plastic cuts crude oil consumption, keeps persistent polymers out of waterways, and uses significantly less energy than virgin resin production.",
            "composting_guide": "",
        },
    },
    {
        "name": "Metal",
        "slug": "metal",
        "description": (
            "Aluminum beverage cans, steel food tins, clean foil trays, and household metal scrap."
        ),
        "color_hex": "#5C6B73",
        "recyclable": True,
        "image_url": "/images/category-metal.jpg",
        "display_order": 2,
        "recommendation": {
            "summary": "Separate aluminum and steel items, empty and rinse food residue, and route clean metal to recycling or authorized scrap centers.",
            "instructions": [
                "Separate aluminum cans and foil from ferrous steel food tins when sorting at multi-stream centers.",
                "Empty liquids and remove excessive food contamination before placing tins in the dry recyclables bin.",
                "Keep clean aluminum foil balled together (at least fist-sized) so sorting machinery does not lose small fragments.",
                "Send larger metal hardware, wires, or non-packaging scrap to authorized metal collection centers.",
            ],
            "recycling_info": "Aluminum and steel can be melted and reformed infinitely without losing structural quality.",
            "safety_precautions": "Watch for sharp edges on opened tin cans or crushed sheet metal; fold lids inside steel cans before handling.",
            "environmental_benefits": "Recycling aluminum saves up to 95% of the energy required to produce primary metal from bauxite ore.",
            "composting_guide": "",
        },
    },
    {
        "name": "Paper",
        "slug": "paper",
        "description": (
            "Office paper, newspapers, magazines, corrugated cardboard boxes, and clean paperboard packaging."
        ),
        "color_hex": "#A67C52",
        "recyclable": True,
        "image_url": "/images/category-paper.jpg",
        "display_order": 3,
        "recommendation": {
            "summary": "Keep paper dry and clean, flatten cardboard boxes, and keep grease-soaked paper out of the recycling stream.",
            "instructions": [
                "Keep paper and cardboard completely dry and clean before placing them in collection bins.",
                "Separate flattened corrugated cardboard boxes from mixed office paper and newsprint.",
                "Avoid mixing heavily oil-stained, wet, or food-contaminated paper (such as greasy pizza boxes) with clean recyclable fiber.",
                "Remove plastic packing tape, bubble mailers, and heavy metal bindings when practical.",
            ],
            "recycling_info": "Clean paper fibers are pulped, screened for ink and adhesives, and pressed into recycled paperboard, packaging, and tissue.",
            "safety_precautions": "Shred confidential personal documents before disposal and keep paper bundles away from ignition sources.",
            "environmental_benefits": "Paper recycling reduces timber harvesting pressure, lowers landfill methane emissions, and conserves water during pulp processing.",
            "composting_guide": "",
        },
    },
    {
        "name": "Glass",
        "slug": "glass",
        "description": (
            "Clear, green, and amber glass bottles, food jars, and non-contaminated beverage containers."
        ),
        "color_hex": "#245B45",
        "recyclable": True,
        "image_url": "/images/category-glass.jpg",
        "display_order": 4,
        "recommendation": {
            "summary": "Separate bottles and jars by local stream rules, remove metal lids, and wrap broken glass safely.",
            "instructions": [
                "Separate clean glass bottles and food jars from ceramics, mirrors, light bulbs, and heat-resistant cookware.",
                "Rinse jars lightly and remove metal or plastic caps before placing glass into collection containers.",
                "Handle broken glass with thick gloves; wrap shards securely in heavy paper or a puncture-proof box labeled 'Broken Glass'.",
                "Follow local drop-off or color-separation guidelines (clear, green, amber) used by your municipal glass recycler.",
            ],
            "recycling_info": "Container glass is crushed into cullet and melted repeatedly at lower furnace temperatures than raw silica sand.",
            "safety_precautions": "Never place loose broken glass directly in thin plastic bags or unlined bins where collection workers could be injured.",
            "environmental_benefits": "Using recycled glass cullet reduces furnace energy demand, lowers CO2 emissions, and preserves natural sand quarries.",
            "composting_guide": "",
        },
    },
    {
        "name": "Organic Waste",
        "slug": "organic-waste",
        "description": (
            "Fruit and vegetable peels, coffee grounds, yard trimmings, dry leaves, and biodegradable food scraps."
        ),
        "color_hex": "#5E8B3D",
        "recyclable": False,
        "image_url": "/images/category-organic.jpg",
        "display_order": 5,
        "recommendation": {
            "summary": "Divert food scraps and garden trimmings from landfills through home composting or municipal organics collection.",
            "instructions": [
                "Separate fruit peels, vegetable trimmings, coffee grounds, eggshells, and garden leaves from all plastics and metals.",
                "Remove produce stickers, rubber bands, and twist ties before adding food scraps to a compost bin.",
                "Balance moisture-rich green kitchen scraps with dry carbon-rich brown materials such as shredded dry leaves or uncoated cardboard.",
                "Use municipal green-waste or anaerobic-digestion collection if home composting is unavailable.",
            ],
            "recycling_info": "Organic waste is transformed through aerobic composting or anaerobic digestion into nutrient-dense soil amendment and biogas.",
            "safety_precautions": "Avoid putting meat, dairy, oils, or pet waste into open backyard compost piles to prevent odors and pests.",
            "environmental_benefits": "Diverting organics from landfills prevents potent methane emissions and returns vital organic carbon and nutrients to soil.",
            "composting_guide": (
                "Layer roughly 2 parts brown carbon material (dry leaves, twigs, shredded plain paper) to 1 part green nitrogen material "
                "(vegetable scraps, coffee grounds). Keep the pile as damp as a wrung-out sponge and turn it every 1-2 weeks for airflow."
            ),
        },
    },
]


class Command(BaseCommand):
    help = "Seed canonical waste categories, disposal recommendations, and active ML model metadata."

    def handle(self, *args, **options) -> None:
        for item in CATEGORIES_DATA:
            rec_data = item["recommendation"]
            category, _ = WasteCategory.objects.update_or_create(
                name=item["name"],
                defaults={
                    "slug": item["slug"],
                    "description": item["description"],
                    "color_hex": item["color_hex"],
                    "recyclable": item["recyclable"],
                    "image_url": item["image_url"],
                    "display_order": item["display_order"],
                },
            )
            DisposalRecommendation.objects.update_or_create(
                category=category,
                defaults={
                    "summary": rec_data["summary"],
                    "instructions": rec_data["instructions"],
                    "recycling_info": rec_data["recycling_info"],
                    "safety_precautions": rec_data["safety_precautions"],
                    "environmental_benefits": rec_data["environmental_benefits"],
                    "composting_guide": rec_data["composting_guide"],
                },
            )

        self._sync_model_version()
        self.stdout.write(self.style.SUCCESS("EcoSort categories and recommendations seeded successfully."))

    def _sync_model_version(self) -> None:
        model_path = Path(settings.ECOSORT_MODEL_PATH)
        metrics_path = Path(settings.ECOSORT_METRICS_PATH)
        metadata_path = model_path.parent / "model_metadata.json"

        version = "mobilenetv2-v1.0"
        architecture = "MobileNetV2 (ImageNet transfer learning + fine-tuning)"
        trained_at = None
        accuracy = None
        precision_macro = None
        recall_macro = None
        f1_macro = None

        if metadata_path.exists():
            with open(metadata_path, "r", encoding="utf-8") as fh:
                meta = json.load(fh)
            version = meta.get("version", version)
            architecture = meta.get("architecture", architecture)
            if meta.get("trained_at"):
                trained_at = parse_datetime(meta["trained_at"])

        if metrics_path.exists():
            with open(metrics_path, "r", encoding="utf-8") as fh:
                metrics = json.load(fh)
            accuracy = metrics.get("accuracy")
            precision_macro = metrics.get("precision_macro")
            recall_macro = metrics.get("recall_macro")
            f1_macro = metrics.get("f1_macro")

        ModelVersion.objects.update_or_create(
            version=version,
            defaults={
                "architecture": architecture,
                "dataset_summary": "TrashNet (Glass, Metal, Paper+Cardboard, Plastic) + AlphaTrash (Organic Waste)",
                "accuracy": accuracy,
                "precision_macro": precision_macro,
                "recall_macro": recall_macro,
                "f1_macro": f1_macro,
                "model_path": str(model_path),
                "is_active": True,
                "is_available": model_path.exists(),
                "trained_at": trained_at,
            },
        )
